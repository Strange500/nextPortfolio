// The runtime is Node 22+, while the project still uses Node 20's type package.
declare module 'node:sqlite' {
  type Value = string | number | bigint | Uint8Array | null
  export class DatabaseSync {
    constructor(path: string)
    exec(sql: string): void
    prepare(sql: string): {
      all(...params: Value[]): Record<string, unknown>[]
      get(...params: Value[]): Record<string, unknown> | undefined
      run(...params: Value[]): { changes: number | bigint }
    }
  }
}
