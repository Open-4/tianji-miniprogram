async function checkText(cloud, content) {
  if (!content || typeof content !== 'string') {
    return { errCode: 0, suggestion: 'pass' };
  }

  if (content.length > 5000) {
    content = content.substring(0, 5000);
  }

  try {
    const result = await cloud.openapi.security.msgSecCheck({
      version: 2,
      scene: 2,
      content
    });

    if (result && result.result) {
      const { suggestion, label } = result.result;
      return {
        errCode: 0,
        suggestion: suggestion || 'pass',
        label: label || 100
      };
    }

    return { errCode: 0, suggestion: 'pass' };
  } catch (err) {
    if (err.errCode === 87014) {
      return { errCode: 87014, suggestion: 'risky', label: 'risky' };
    }
    console.error('msgSecCheck error:', err);
    return { errCode: err.errCode || -1, suggestion: 'pass', error: err.errMsg };
  }
}

async function checkImage(cloud, fileUrl) {
  if (!fileUrl) {
    return { errCode: 0, suggestion: 'pass' };
  }

  try {
    const result = await cloud.openapi.security.imgSecCheck({
      media: {
        contentType: 'application/json',
        value: Buffer.from(JSON.stringify({ img_url: fileUrl }))
      }
    });

    if (result && result.result) {
      return {
        errCode: 0,
        suggestion: result.result.suggestion || 'pass',
        label: result.result.label || 100
      };
    }

    return { errCode: 0, suggestion: 'pass' };
  } catch (err) {
    if (err.errCode === 87014) {
      return { errCode: 87014, suggestion: 'risky', label: 'risky' };
    }
    console.error('imgSecCheck error:', err);
    return { errCode: err.errCode || -1, suggestion: 'pass', error: err.errMsg };
  }
}

function shouldBlock(checkResult) {
  if (!checkResult) return false;
  return checkResult.suggestion === 'risky' || checkResult.suggestion === 'block';
}

function shouldReview(checkResult) {
  if (!checkResult) return false;
  return checkResult.suggestion === 'review' || checkResult.suggestion === 'risky';
}

module.exports = {
  checkText,
  checkImage,
  shouldBlock,
  shouldReview
};
