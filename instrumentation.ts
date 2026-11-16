/** Next.js 伺服器啟動時執行一次：檢查環境變數並記錄問題 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { logEnvProblems } = await import('./lib/env')
    logEnvProblems()
  }
}
