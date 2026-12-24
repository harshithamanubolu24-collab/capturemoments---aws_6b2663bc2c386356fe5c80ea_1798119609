/* ==========================================================================
   Capturing Moments — AWS Service Integration Layer
   Supports Demo Mode (Local DynamoDB + S3 + Cognito simulation) AND
   Live AWS Mode (API Gateway + Lambda + DynamoDB + S3 Presigned + Cognito)
   ========================================================================== */

(function (global) {
  'use strict';

  const AWS_CONFIG = {
    // Flip demoMode to false and populate endpoints after deploying aws/template.yaml
    demoMode: true,
    region: 'ap-south-1',
    apiGatewayBaseUrl: 'https://xxxxxxxxxx.execute-api.ap-south-1.amazonaws.com/prod',
    cognito: {
      userPoolId: 'ap-south-1_XXXXXXXXX',
      clientId: 'xxxxxxxxxxxxxxxxxxxxxxxxxx',
      domain: 'capturing-moments.auth.ap-south-1.amazoncognito.com'
    },
    s3: {
      portfolioBucket: 'capturing-moments-portfolios-prod',
      cloudFrontDomain: 'https://dxxxxxxxxxxxx.cloudfront.net'
    },
    snsTopicArn: 'arn:aws:sns:ap-south-1:123456789012:capturing-moments-booking-alerts',
    sesSender: 'bookings@capturingmoments.aws'
  };

  const LOG_KEY = 'cm_aws_activity_log_v1';

  function nowTime() {
    const d = new Date();
    return d.toTimeString().slice(0, 8);
  }

  function loadLogs() {
    try {
      const raw = localStorage.getItem(LOG_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return [
      { time: '10:00:02', service: 'CloudFront', message: 'GET /index.html -> 200 OK (Edge Cache Hit: BLR50-P1)' },
      { time: '10:00:04', service: 'DynamoDB', message: 'Query Table=CM_Photographers Index=GSI_StatusKey (status=approved) -> 5 items' },
      { time: '10:00:05', service: 'S3', message: 'Served 6 portfolio assets via Origin Access Control (OAC)' },
      { time: '10:02:18', service: 'Cognito', message: 'Token verification initialized (ap-south-1 User Pool)' },
      { time: '10:04:41', service: 'SNS / SES', message: 'Booking alert topic subscribed (capturing-moments-booking-alerts)' }
    ];
  }

  let activityLog = loadLogs();

  function logEvent(service, message) {
    const entry = { time: nowTime(), service, message };
    activityLog.unshift(entry);
    activityLog = activityLog.slice(0, 60);
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(activityLog));
    } catch (e) {}
    return entry;
  }

  const AWSService = {
    config: AWS_CONFIG,

    getModeLabel() {
      return AWS_CONFIG.demoMode
        ? 'AWS Ready · Demo Mode (Local DynamoDB Simulation)'
        : `Connected · AWS ${AWS_CONFIG.region}`;
    },

    getLogs() {
      return activityLog.slice();
    },

    clearLogs() {
      activityLog = [];
      logEvent('CloudWatch', 'Activity log stream cleared by administrator');
    },

    log: logEvent,

    /* Simulated / Live API Gateway Wrapper */
    async request(method, path, payload) {
      if (!AWS_CONFIG.demoMode) {
        const token = sessionStorage.getItem('cm_cognito_id_token') || '';
        const res = await fetch(`${AWS_CONFIG.apiGatewayBaseUrl}${path}`, {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: payload ? JSON.stringify(payload) : undefined
        });
        logEvent('API Gateway', `${method} ${path} -> ${res.status}`);
        if (!res.ok) throw new Error(`AWS API Error: ${res.status}`);
        return res.json();
      }
      logEvent('API Gateway', `${method} ${path} -> 200 OK (Lambda -> DynamoDB)`);
      return { ok: true, simulated: true, path };
    },

    /* Simulated S3 Presigned Upload helper (compresses image safely for localStorage) */
    async uploadPortfolioImage(file, photographerId) {
      const safeName = (file.name || 'photo.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
      const s3Key = `portfolios/${photographerId}/${Date.now()}-${safeName}`;

      if (!AWS_CONFIG.demoMode) {
        const { uploadUrl, publicUrl } = await this.request('POST', '/s3/presign', {
          key: s3Key,
          contentType: file.type
        });
        await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file
        });
        logEvent('S3', `PUT s3://${AWS_CONFIG.s3.portfolioBucket}/${s3Key} -> 200 OK`);
        return { url: publicUrl, s3Key };
      }

      const dataUrl = await compressImageToDataUrl(file, 960, 0.78);
      logEvent('S3', `Presigned PUT simulated -> s3://${AWS_CONFIG.s3.portfolioBucket}/${s3Key}`);
      return { url: dataUrl, s3Key };
    },

    notify(channel, recipient, subject) {
      logEvent(channel || 'SNS / SES', `Sent "${subject}" to ${recipient}`);
    },

    authEvent(action, email, role) {
      logEvent('Cognito', `${action} · ${email} (Group: ${role})`);
    },

    dbEvent(operation, table, detail) {
      logEvent('DynamoDB', `${operation} ${table}${detail ? ' · ' + detail : ''}`);
    }
  };

  function compressImageToDataUrl(file, maxWidth, quality) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.onload = (ev) => {
        const img = new Image();
        img.onerror = () => resolve(ev.target.result);
        img.onload = () => {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  global.AWSService = AWSService;
})(window);
