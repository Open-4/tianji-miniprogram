const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

const { COLLECTION, POST_STATUS, CONTENT_MOD_STATUS, REPORT_STATUS } = require('../common/constants');
const { success, fail } = require('../common/utils');
const { checkText, checkImage, shouldBlock } = require('../common/content-security');

const ADMIN_OPENIDS = (process.env.ADMIN_OPENIDS || '').split(',').filter(Boolean);

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) return fail('未登录', -401);

  const { action } = event;

  const publicActions = ['checkText', 'checkImage'];
  const adminActions = ['getPendingList', 'getReportList', 'approve', 'reject', 'dismissReport', 'banPost'];

  if (adminActions.includes(action)) {
    if (!ADMIN_OPENIDS.includes(OPENID)) {
      return fail('无管理员权限', -403);
    }
  }

  const handlers = {
    checkText: () => handleCheckText(event),
    checkImage: () => handleCheckImage(event),
    getPendingList: () => getPendingList(event),
    getReportList: () => getReportList(event),
    approve: () => approveContent(event),
    reject: () => rejectContent(event),
    dismissReport: () => dismissReport(event),
    banPost: () => banPost(event)
  };

  const handler = handlers[action];
  if (!handler) return fail(`未知操作: ${action}`);

  try {
    return await handler();
  } catch (err) {
    console.error(`contentReview.${action} error:`, err);
    return fail('服务器错误', -500);
  }
};

async function handleCheckText(event) {
  const { content } = event;
  if (!content) return fail('缺少内容');

  const result = await checkText(cloud, content);

  return success({
    suggestion: result.suggestion,
    blocked: shouldBlock(result),
    label: result.label
  });
}

async function handleCheckImage(event) {
  const { fileUrl } = event;
  if (!fileUrl) return fail('缺少图片URL');

  const result = await checkImage(cloud, fileUrl);

  return success({
    suggestion: result.suggestion,
    blocked: shouldBlock(result),
    label: result.label
  });
}

async function getPendingList(event) {
  const { page = 1, pageSize = 20, type = 'post' } = event;
  const ps = Math.min(Math.max(1, pageSize), 50);
  const skip = (Math.max(1, page) - 1) * ps;

  if (type === 'post') {
    const query = db.collection(COLLECTION.POSTS)
      .where({ status: POST_STATUS.HIDDEN });

    const countResult = await query.count();
    const total = countResult.total;

    const postsResult = await query
      .orderBy('created_at', 'desc')
      .skip(skip)
      .limit(ps)
      .get();

    return success({
      items: postsResult.data,
      type: 'post',
      pagination: { page, pageSize: ps, total }
    });
  }

  return fail('不支持的审核类型');
}

async function getReportList(event) {
  const { page = 1, pageSize = 20, status = REPORT_STATUS.PENDING } = event;
  const ps = Math.min(Math.max(1, pageSize), 50);
  const skip = (Math.max(1, page) - 1) * ps;

  const query = db.collection(COLLECTION.REPORTS)
    .where({ status });

  const countResult = await query.count();
  const total = countResult.total;

  const reportsResult = await query
    .orderBy('created_at', 'desc')
    .skip(skip)
    .limit(ps)
    .get();

  const reports = reportsResult.data;

  const postIds = [...new Set(reports.map(r => r.post_id).filter(Boolean))];
  if (postIds.length > 0) {
    const postsResult = await db.collection(COLLECTION.POSTS)
      .where({ _id: _.in(postIds) })
      .get();
    const postMap = {};
    for (const p of postsResult.data) postMap[p._id] = p;
    for (const r of reports) {
      r.post_detail = postMap[r.post_id] || null;
    }
  }

  return success({
    items: reports,
    pagination: { page, pageSize: ps, total }
  });
}

async function approveContent(event) {
  const { postId } = event;
  if (!postId) return fail('缺少帖子ID');

  const postResult = await db.collection(COLLECTION.POSTS).doc(postId).get();
  if (!postResult.data) return fail('帖子不存在');

  await db.collection(COLLECTION.POSTS).doc(postId).update({
    data: {
      status: POST_STATUS.ACTIVE,
      is_hidden: false,
      updated_at: new Date()
    }
  });

  return success({ message: '审核通过' });
}

async function rejectContent(event) {
  const { postId, reason = '' } = event;
  if (!postId) return fail('缺少帖子ID');

  const postResult = await db.collection(COLLECTION.POSTS).doc(postId).get();
  if (!postResult.data) return fail('帖子不存在');

  await db.collection(COLLECTION.POSTS).doc(postId).update({
    data: {
      status: POST_STATUS.DELETED,
      is_hidden: true,
      reject_reason: reason,
      updated_at: new Date()
    }
  });

  return success({ message: '已驳回并删除' });
}

async function dismissReport(event) {
  const { reportId } = event;
  if (!reportId) return fail('缺少举报ID');

  await db.collection(COLLECTION.REPORTS).doc(reportId).update({
    data: {
      status: REPORT_STATUS.DISMISSED,
      resolved_at: new Date()
    }
  });

  return success({ message: '举报已忽略' });
}

async function banPost(event) {
  const { reportId, postId, reason = '' } = event;
  if (!postId) return fail('缺少帖子ID');

  await db.collection(COLLECTION.POSTS).doc(postId).update({
    data: {
      status: POST_STATUS.DELETED,
      is_hidden: true,
      reject_reason: reason,
      updated_at: new Date()
    }
  });

  if (reportId) {
    await db.collection(COLLECTION.REPORTS).doc(reportId).update({
      data: {
        status: REPORT_STATUS.RESOLVED,
        resolved_at: new Date()
      }
    });
  }

  return success({ message: '帖子已封禁' });
}
