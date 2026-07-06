const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;
const $ = db.command.aggregate;

const { COLLECTION, POST_STATUS, COMMENT_STATUS, REPORT_STATUS, VALID_TAGS } = require('../common/constants');
const { success, fail } = require('../common/utils');
const { checkText, checkImage, shouldBlock, shouldReview } = require('../common/content-security');

const MAX_POST_LENGTH = 2000;
const MAX_COMMENT_LENGTH = 500;
const MAX_IMAGES = 9;
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return fail('未登录', -401);

  const { action } = event;
  const handlers = {
    createPost: () => createPost(OPENID, event),
    getFeed: () => getFeed(OPENID, event),
    getPostDetail: () => getPostDetail(OPENID, event),
    updatePost: () => updatePost(OPENID, event),
    deletePost: () => deletePost(OPENID, event),
    addComment: () => addComment(OPENID, event),
    getComments: () => getComments(OPENID, event),
    likePost: () => likePost(OPENID, event),
    likeComment: () => likeComment(OPENID, event),
    reportPost: () => reportPost(OPENID, event)
  };

  const handler = handlers[action];
  if (!handler) return fail(`未知操作: ${action}`);

  try {
    return await handler();
  } catch (err) {
    console.error(`community.${action} error:`, err);
    return fail('服务器错误', -500);
  }
};

async function createPost(openid, event) {
  const { content, images = [], tag = '讨论', nickname = '天机用户', avatar = '' } = event;

  if (!content || !content.trim()) return fail('内容不能为空');
  if (content.length > MAX_POST_LENGTH) return fail(`内容不能超过${MAX_POST_LENGTH}字`);
  if (images.length > MAX_IMAGES) return fail(`图片不能超过${MAX_IMAGES}张`);
  if (!VALID_TAGS.includes(tag)) return fail('无效标签');

  let postStatus = POST_STATUS.ACTIVE;

  const textCheck = await checkText(cloud, content);
  if (shouldBlock(textCheck)) {
    return fail('内容包含违规信息，请修改后重试');
  }
  if (shouldReview(textCheck)) {
    postStatus = POST_STATUS.HIDDEN;
  }

  if (images.length > 0) {
    for (const img of images) {
      const imgCheck = await checkImage(cloud, img);
      if (shouldBlock(imgCheck)) {
        return fail('图片包含违规内容，请更换');
      }
      if (shouldReview(imgCheck)) {
        postStatus = POST_STATUS.HIDDEN;
      }
    }
  }

  const now = new Date();
  const postData = {
    user_openid: openid,
    author_nickname: nickname,
    author_avatar: avatar,
    content: content.trim(),
    images,
    tag,
    like_count: 0,
    comment_count: 0,
    share_count: 0,
    is_pinned: false,
    is_hidden: postStatus === POST_STATUS.HIDDEN,
    status: postStatus,
    created_at: now,
    updated_at: now
  };

  const result = await db.collection(COLLECTION.POSTS).add({ data: postData });

  return success({
    _id: result._id,
    status: postStatus,
    message: postStatus === POST_STATUS.HIDDEN ? '发布成功，等待审核' : '发布成功'
  });
}

async function getFeed(openid, event) {
  const {
    page = 1,
    pageSize = DEFAULT_PAGE_SIZE,
    sortBy = 'latest',
    tag
  } = event;

  const ps = Math.min(Math.max(1, pageSize), MAX_PAGE_SIZE);
  const skip = (Math.max(1, page) - 1) * ps;

  let query = db.collection(COLLECTION.POSTS)
    .where({ status: POST_STATUS.ACTIVE });

  if (tag && VALID_TAGS.includes(tag)) {
    query = db.collection(COLLECTION.POSTS)
      .where({ status: POST_STATUS.ACTIVE, tag });
  }

  const countResult = await query.count();
  const total = countResult.total;

  let orderField = 'created_at';
  let orderDirection = 'desc';
  if (sortBy === 'hot') {
    orderField = 'like_count';
    orderDirection = 'desc';
  }

  const postsResult = await query
    .orderBy(orderField, orderDirection)
    .orderBy('is_pinned', 'desc')
    .skip(skip)
    .limit(ps)
    .get();

  const posts = postsResult.data;
  const postIds = posts.map(p => p._id);

  if (postIds.length > 0) {
    const likesResult = await db.collection(COLLECTION.POSTS + '_likes')
      .where({
        user_openid: openid,
        post_id: _.in(postIds)
      })
      .get();

    const likedSet = new Set(likesResult.data.map(l => l.post_id));
    for (const post of posts) {
      post.liked = likedSet.has(post._id);
    }
  }

  return success({
    posts,
    pagination: {
      page: Math.max(1, page),
      pageSize: ps,
      total,
      totalPages: Math.ceil(total / ps)
    }
  });
}

async function getPostDetail(openid, event) {
  const { postId } = event;
  if (!postId) return fail('缺少帖子ID');

  const postResult = await db.collection(COLLECTION.POSTS).doc(postId).get();
  const post = postResult.data;

  if (!post || post.status === POST_STATUS.DELETED) {
    return fail('帖子不存在');
  }

  const likeResult = await db.collection(COLLECTION.POSTS + '_likes')
    .where({ user_openid: openid, post_id: postId })
    .get();

  post.liked = likeResult.data.length > 0;

  const topComments = await db.collection(COLLECTION.COMMENTS)
    .where({
      post_id: postId,
      status: COMMENT_STATUS.ACTIVE,
      reply_to_comment_id: _.exists(false)
    })
    .orderBy('created_at', 'asc')
    .limit(20)
    .get();

  post.comments = topComments.data;

  return success(post);
}

async function updatePost(openid, event) {
  const { postId, content, images, tag } = event;
  if (!postId) return fail('缺少帖子ID');

  const postResult = await db.collection(COLLECTION.POSTS).doc(postId).get();
  const post = postResult.data;

  if (!post) return fail('帖子不存在');
  if (post.user_openid !== openid) return fail('无权修改', -403);
  if (post.status === POST_STATUS.DELETED) return fail('帖子已删除');

  const updates = { updated_at: new Date() };

  if (content !== undefined) {
    if (!content.trim()) return fail('内容不能为空');
    if (content.length > MAX_POST_LENGTH) return fail(`内容不能超过${MAX_POST_LENGTH}字`);

    const textCheck = await checkText(cloud, content);
    if (shouldBlock(textCheck)) return fail('内容包含违规信息');
    updates.content = content.trim();
    if (shouldReview(textCheck)) {
      updates.status = POST_STATUS.HIDDEN;
      updates.is_hidden = true;
    }
  }

  if (images !== undefined) {
    if (images.length > MAX_IMAGES) return fail(`图片不能超过${MAX_IMAGES}张`);
    updates.images = images;
  }

  if (tag !== undefined) {
    if (!VALID_TAGS.includes(tag)) return fail('无效标签');
    updates.tag = tag;
  }

  await db.collection(COLLECTION.POSTS).doc(postId).update({ data: updates });

  return success({ message: '更新成功' });
}

async function deletePost(openid, event) {
  const { postId } = event;
  if (!postId) return fail('缺少帖子ID');

  const postResult = await db.collection(COLLECTION.POSTS).doc(postId).get();
  const post = postResult.data;

  if (!post) return fail('帖子不存在');
  if (post.user_openid !== openid) return fail('无权删除', -403);

  await db.collection(COLLECTION.POSTS).doc(postId).update({
    data: {
      status: POST_STATUS.DELETED,
      updated_at: new Date()
    }
  });

  return success({ message: '删除成功' });
}

async function addComment(openid, event) {
  const { postId, content, replyToCommentId, replyToUser, nickname = '天机用户' } = event;

  if (!postId) return fail('缺少帖子ID');
  if (!content || !content.trim()) return fail('评论不能为空');
  if (content.length > MAX_COMMENT_LENGTH) return fail(`评论不能超过${MAX_COMMENT_LENGTH}字`);

  const postResult = await db.collection(COLLECTION.POSTS).doc(postId).get();
  const post = postResult.data;
  if (!post || post.status !== POST_STATUS.ACTIVE) return fail('帖子不存在或已隐藏');

  const textCheck = await checkText(cloud, content);
  if (shouldBlock(textCheck)) return fail('评论包含违规信息');

  const now = new Date();
  const commentData = {
    post_id: postId,
    user_openid: openid,
    author_nickname: nickname,
    content: content.trim(),
    reply_to_user: replyToUser || '',
    reply_to_comment_id: replyToCommentId || '',
    like_count: 0,
    status: COMMENT_STATUS.ACTIVE,
    created_at: now
  };

  const result = await db.collection(COLLECTION.COMMENTS).add({ data: commentData });

  await db.collection(COLLECTION.POSTS).doc(postId).update({
    data: {
      comment_count: _.inc(1),
      updated_at: now
    }
  });

  return success({ _id: result._id, message: '评论成功' });
}

async function getComments(openid, event) {
  const { postId, page = 1, pageSize = 20 } = event;
  if (!postId) return fail('缺少帖子ID');

  const ps = Math.min(Math.max(1, pageSize), 50);
  const skip = (Math.max(1, page) - 1) * ps;

  const query = db.collection(COLLECTION.COMMENTS)
    .where({ post_id: postId, status: COMMENT_STATUS.ACTIVE });

  const countResult = await query.count();
  const total = countResult.total;

  const commentsResult = await query
    .orderBy('created_at', 'asc')
    .skip(skip)
    .limit(ps)
    .get();

  const comments = commentsResult.data;

  const repliesResult = await db.collection(COLLECTION.COMMENTS)
    .where({
      post_id: postId,
      status: COMMENT_STATUS.ACTIVE,
      reply_to_comment_id: _.exists(true)
    })
    .get();

  const replyMap = {};
  for (const reply of repliesResult.data) {
    const parentId = reply.reply_to_comment_id;
    if (!replyMap[parentId]) replyMap[parentId] = [];
    replyMap[parentId].push(reply);
  }

  for (const comment of comments) {
    comment.replies = replyMap[comment._id] || [];
  }

  return success({
    comments,
    pagination: { page, pageSize: ps, total }
  });
}

async function likePost(openid, event) {
  const { postId } = event;
  if (!postId) return fail('缺少帖子ID');

  const postResult = await db.collection(COLLECTION.POSTS).doc(postId).get();
  if (!postResult.data) return fail('帖子不存在');

  const likesCol = db.collection(COLLECTION.POSTS + '_likes');
  const existing = await likesCol
    .where({ user_openid: openid, post_id: postId })
    .get();

  if (existing.data.length > 0) {
    await likesCol.doc(existing.data[0]._id).remove();
    await db.collection(COLLECTION.POSTS).doc(postId).update({
      data: { like_count: _.inc(-1) }
    });
    return success({ liked: false, message: '已取消点赞' });
  }

  await likesCol.add({
    data: {
      user_openid: openid,
      post_id: postId,
      created_at: new Date()
    }
  });
  await db.collection(COLLECTION.POSTS).doc(postId).update({
    data: { like_count: _.inc(1) }
  });

  return success({ liked: true, message: '点赞成功' });
}

async function likeComment(openid, event) {
  const { commentId } = event;
  if (!commentId) return fail('缺少评论ID');

  const commentResult = await db.collection(COLLECTION.COMMENTS).doc(commentId).get();
  if (!commentResult.data) return fail('评论不存在');

  const likesCol = db.collection(COLLECTION.COMMENTS + '_likes');
  const existing = await likesCol
    .where({ user_openid: openid, comment_id: commentId })
    .get();

  if (existing.data.length > 0) {
    await likesCol.doc(existing.data[0]._id).remove();
    await db.collection(COLLECTION.COMMENTS).doc(commentId).update({
      data: { like_count: _.inc(-1) }
    });
    return success({ liked: false });
  }

  await likesCol.add({
    data: {
      user_openid: openid,
      comment_id: commentId,
      created_at: new Date()
    }
  });
  await db.collection(COLLECTION.COMMENTS).doc(commentId).update({
    data: { like_count: _.inc(1) }
  });

  return success({ liked: true });
}

async function reportPost(openid, event) {
  const { postId, reason, description = '' } = event;
  if (!postId) return fail('缺少帖子ID');
  if (!reason) return fail('请选择举报原因');

  const postResult = await db.collection(COLLECTION.POSTS).doc(postId).get();
  if (!postResult.data) return fail('帖子不存在');

  const existing = await db.collection(COLLECTION.REPORTS)
    .where({
      reporter_openid: openid,
      post_id: postId,
      status: REPORT_STATUS.PENDING
    })
    .get();

  if (existing.data.length > 0) {
    return fail('已举报，请勿重复提交');
  }

  const now = new Date();
  await db.collection(COLLECTION.REPORTS).add({
    data: {
      reporter_openid: openid,
      post_id: postId,
      target_user_openid: postResult.data.user_openid,
      reason,
      description,
      status: REPORT_STATUS.PENDING,
      created_at: now
    }
  });

  return success({ message: '举报已提交，我们会尽快处理' });
}
