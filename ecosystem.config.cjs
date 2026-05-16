module.exports = {
  apps: [
    {
      name: "personal-goals-tracker",
      script: "./server/dist/index.js",
      cwd: "/opt/personal-goals-tracker/current",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
        DATA_DIR: "./server/data"
      }
    }
  ]
};
