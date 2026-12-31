/** 演出の待ち時間。画面のタップで残りをまとめて飛ばせる */
export class Timeline {
  /** 飛ばした直後のタップで、意図せず次の操作をしてしまうのを防ぐ時間 */
  private static readonly GUARD = 350

  private running = false
  private skipping = false
  private skippedAt = -Infinity
  private release: (() => void) | null = null

  get busy(): boolean {
    return this.running || performance.now() - this.skippedAt < Timeline.GUARD
  }

  begin(): void {
    this.running = true
    this.skipping = false
  }

  end(): void {
    this.running = false
  }

  skip(): void {
    if (!this.running || this.skipping) return
    this.skipping = true
    this.skippedAt = performance.now()
    this.release?.()
  }

  /** ボイスなどが終わるまで待つ。wait と同じく、タップで飛ばせる */
  waitFor(task: Promise<unknown>): Promise<void> {
    if (this.skipping) return Promise.resolve()
    return new Promise((resolve) => {
      const finish = () => {
        // 飛ばした後に終わったときは、次の演出の待ち時間に触らない
        if (this.release === finish) this.release = null
        resolve()
      }
      this.release = finish
      void task.then(finish)
    })
  }

  wait(ms: number): Promise<void> {
    if (this.skipping) return Promise.resolve()
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer)
        this.release = null
        resolve()
      }
      const timer = setTimeout(finish, ms)
      this.release = finish
    })
  }
}
