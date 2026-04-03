import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import axios from "axios";
import { systemInfo } from "./modules/info.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 递归扫描 tasks 目录
function scanTasks(dir, prefix = "") {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      results.push(...scanTasks(full, `${prefix}${entry.name}/`));
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      results.push(prefix + entry.name);
    }
  }

  return results;
}

// 自动加载任务
async function loadCommands() {
  const commands = {
    info: {
      fn: () => {
        console.log("【主系统 · 系统信息】");
        console.log(systemInfo());
      },
      description: "显示系统信息"
    }
  };

  const tasksDir = path.join(__dirname, "tasks");
  const files = scanTasks(tasksDir);

  for (const file of files) {
    const name = file.replace(".js", "").replace(/\//g, " ");
    const mod = await import(`./tasks/${file}`);

    const fn =
      mod[`${file.split("/").pop().replace(".js", "")}Task`] || mod.default;

    const description = mod.description || "（无描述）";

    if (typeof fn === "function") {
      commands[name] = { fn, description };
    }
  }

  return commands;
}

// 网络请求
async function fetchData() {
  const url = "https://api.github.com/repos/Rroqheo/claude-code";
  const res = await axios.get(url);

  console.log("\n【主系统 · 网络请求成功】");
  console.log("仓库名称：", res.data.name);
  console.log("Stars：", res.data.stargazers_count);
}

function parseArgs(rawArgs) {
  const args = {};
  for (let i = 0; i < rawArgs.length; i++) {
    const arg = rawArgs[i];
    if (arg.startsWith("--")) {
      const key = arg.replace("--", "");
      const next = rawArgs[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

async function main() {
  const raw = process.argv.slice(2);
  console.log("【主系统 · 参数解析】", raw);

  const content = fs.readFileSync("README.md", "utf-8");
  console.log("【主系统 · 文件读取成功】");
  console.log(content.slice(0, 200));

  const commands = await loadCommands();

  const cmd = raw.slice(0, 2).join(" "); // 支持二级命令
  const flags = parseArgs(raw.slice(cmd.split(" ").length));

  if (cmd === "help") {
    console.log("【主系统 · 可用命令】");
    for (const [name, info] of Object.entries(commands)) {
      console.log(`  ${name.padEnd(15)} ${info.description}`);
    }
    return;
  }

  if (commands[cmd]) {
    commands[cmd].fn(flags);
  } else {
    console.log(`【主系统 · 未知命令】 ${cmd}`);
  }

  await fetchData();
}

main();
