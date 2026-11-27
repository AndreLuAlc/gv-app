import { route } from './_lib/http.js';

export default route({
  async GET({ user }) { return { name: user.name }; }
});
