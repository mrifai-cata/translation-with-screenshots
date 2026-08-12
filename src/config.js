require('dotenv').config();

// Nothing is required at load time — repo/feHost/login are only needed for
// the phases that use them, and CLI flags can supply them instead of .env.
function loadConfig() {
  const env = process.env;
  return {
    repo: env.TARGET_REPO || null,
    feHost: env.FE_HOST ? env.FE_HOST.replace(/\/+$/, '') : null,
    username: env.USERNAME || null,
    password: env.PASSWORD || null,
    localazyProject: env.LOCALAZY_PROJECT || null,
  };
}

module.exports = { loadConfig };
