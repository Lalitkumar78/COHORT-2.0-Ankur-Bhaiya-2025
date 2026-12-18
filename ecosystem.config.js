module.exports = {
  apps: [
    {
      name: 'ai-review-backend',
      cwd: './backend',
      script: 'src/server.js',
      instances: 'max', // cluster mode across all CPU cores on the EC2 instance
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
      },
      max_memory_restart: '400M',
      error_file: './backend/logs/pm2-error.log',
      out_file: './backend/logs/pm2-out.log',
      merge_logs: true,
      time: true,
    },
  ],
};
