import type { SttAdapter } from "./types";
export class MockStt implements SttAdapter {
  constructor(private responses: string[] = []) {}
  isAvailable() { return true; }
  async listen() { return {text:this.responses.shift() ?? "",source:"sample"}; }
  cancel() {}
}
