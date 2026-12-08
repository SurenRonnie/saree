// PM2 process for the Varnam Saree site. Started/reloaded by deploy/deploy.sh.
// One instance only: the Next.js data cache is in-process, and admin edits refresh it
// (revalidateTag); several instances would serve stale pages until their own caches expire.
module.exports = {
  apps: [
    {
      name: "varnam",
      cwd: "/var/www/varnam/current",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3100 -H 127.0.0.1",
      exec_mode: "fork",
      instances: 1,
      env: { NODE_ENV: "production" },
      max_memory_restart: "1200M",
      kill_timeout: 10000,
      time: true,
    },
  ],
};
