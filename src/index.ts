#!/usr/bin/env node

import { Command } from "commander";
import { execa } from "execa";
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path/posix";
import { cwd } from "process";

const program = new Command();

program.name('shard')
  .description('Polyrepo microservices toolkit')
  .version('0.1.0');

program.command('init <projectName>')
  .description('Initialize new shard project')
  .action(async (projectName) => {
    const projectPath = join(cwd(), projectName);
    mkdirSync(projectPath, { recursive: true });

    await execa('git', ['init'], { cwd: projectPath });

    const infraDir = join(projectPath, "infra", "docker", "gateway");
    mkdirSync(infraDir, { recursive: true });

    const compose = `version: "3.9"

networks:
  shard_net:
    driver: bridge

services:
  gateway:
    image: nginx:1.27-alpine
    volumes:
      - ./gateway/nginx.conf:/etc/nginx/nginx.conf:ro
    ports:
      - "80:80"
    networks:
      - shard_net

  broker:
    image: redpandadata/redpanda:v24.2.3
    command:
      - redpanda start --smp 1 --overprovisioned --node-id 0
        --kafka-addr PLAINTEXT://0.0.0.0:9092
        --advertise-kafka-addr PLAINTEXT://broker:9092
    ports:
      - "9092:9092"
    networks:
      - shard_net
`;
    writeFileSync(join(projectPath, "infra", "docker", "docker-compose.yml"), compose);

    const nginxConf = `events {}
http {
  server {
    listen 80;
    location / {
      return 200 'Shard Gateway is running';
    }
  }
}
`;
    writeFileSync(join(infraDir, "nginx.conf"), nginxConf);

    console.log(`✅ Project ${projectName} initialized`);
    console.log(`➡  cd ${projectName} && docker compose -f infra/docker/docker-compose.yml up -d`);
  });

program.parse();
