export function systemInfo() {
  return {
    cwd: process.cwd(),
    node: process.version,
    time: new Date().toISOString()
  };
}
