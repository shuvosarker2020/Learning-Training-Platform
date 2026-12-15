module.exports = {
  apps: [
    {
      name: 'ngntc-live-platform',
      cwd: '../backend',
      script: 'src/server.js',
      instances: 'max',
      exec_mode: 'cluster',
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
        HOST: '0.0.0.0',
        SERVE_FRONTEND: 'true',
      },
      merge_logs: true,
      out_file: '../logs/ngntc-out.log',
      error_file: '../logs/ngntc-error.log',
      time: true,
    },
  ],
};
