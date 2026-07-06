// 天机 - 社区云函数
// 路径: cloud/functions/community/index.js
// 负责人: 后端小算

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  if (!openid) {
    return { success: false, error: '获取openid失败' };
  }

  const { action } = event;

  switch (action) {
    case 'createPost':
      return await createPost(event, openid);
    case 'getPosts':
      return await getPosts(event, openid);
    case 'likePost':
      return await likePost(event, openid);
    case 'addComment':
      return await addComment(event, openid);
    case 'getComments':
      return await getComments(event);
    case 'deletePost':
      return await deletePost(event, openid);
    default:
      return { success: false, error: '未知操作: ' + action };
  }
};

async function createPost(event, openid) {
  const { content, images, tags } = event;

  if (!content || !content.trim()) {
    return { success: false, error: '内容不能为空' };
  }

  const user = await db.collection('users').doc(openid).get();
  const userData = user.data;

  const post = {
    userId: openid,
    authorName: userData.nickname || '天机用户',
    authorAvatar: userData.avatarUrl || '',
    content: content.trim(),
    images: images || [],
    tags: tags || [],
    likeCount: 0,
    commentCount: 0,
    shareCount: 0,
    status: 'published',
    createdAt: db.serverDate(),
    updatedAt: db.serverDate()
  };

  try {
    const result = await db.collection('community_posts').add({ data: post });
    return { success: true, data: { _id: result._id } };
  } catch (e) {
    return { success: false, error: '发帖失败: ' + e.message };
  }
}

async function getPosts(event, openid) {
  const { tag, page = 1, pageSize = 20 } = event;

  const where = { status: 'published' };
  if (tag) {
    where.tags = tag;
  }

  try {
    const result = await db.collection('community_posts')
      .where(where)
      .orderBy('createdAt', 'desc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();
    return { success: true, data: result.data };
  } catch (e) {
    return { success: false, error: '查询失败' };
  }
}

async function likePost(event, openid) {
  const { postId } = event;

  if (!postId) {
    return { success: false, error: '缺少帖子ID' };
  }

  try {
    await db.collection('community_posts').doc(postId).update({
      data: { likeCount: db.command.inc(1) }
    });
    return { success: true };
  } catch (e) {
    return { success: false, error: '点赞失败' };
  }
}

async function addComment(event, openid) {
  const { postId, content, parentId } = event;

  if (!postId || !content) {
    return { success: false, error: '缺少帖子ID或评论内容' };
  }

  const user = await db.collection('users').doc(openid).get();
  const userData = user.data;

  const comment = {
    postId,
    userId: openid,
    authorName: userData.nickname || '天机用户',
    content,
    parentId: parentId || null,
    likeCount: 0,
    status: 'active',
    createdAt: db.serverDate()
  };

  try {
    const result = await db.collection('comments').add({ data: comment });
    await db.collection('community_posts').doc(postId).update({
      data: { commentCount: db.command.inc(1) }
    });
    return { success: true, data: { _id: result._id } };
  } catch (e) {
    return { success: false, error: '评论失败: ' + e.message };
  }
}

async function getComments(event) {
  const { postId, page = 1, pageSize = 50 } = event;

  if (!postId) {
    return { success: false, error: '缺少帖子ID' };
  }

  try {
    const result = await db.collection('comments')
      .where({ postId, status: 'active' })
      .orderBy('createdAt', 'asc')
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .get();
    return { success: true, data: result.data };
  } catch (e) {
    return { success: false, error: '查询失败' };
  }
}

async function deletePost(event, openid) {
  const { postId } = event;

  if (!postId) {
    return { success: false, error: '缺少帖子ID' };
  }

  try {
    const post = await db.collection('community_posts').doc(postId).get();
    if (!post.data || post.data.userId !== openid) {
      return { success: false, error: '无权限删除' };
    }
    await db.collection('community_posts').doc(postId).update({
      data: { status: 'deleted', updatedAt: db.serverDate() }
    });
    return { success: true };
  } catch (e) {
    return { success: false, error: '删除失败' };
  }
}
