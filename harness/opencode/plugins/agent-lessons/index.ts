import { Plugin } from '@opencode/plugin';
import { HooksCore } from './core.ts';

export default Plugin.define({
  id: 'agent-lessons',
  async setup(ctx) {
    const core = new HooksCore();
    await core.register(ctx);
    return () => core.dispose();
  },
});
