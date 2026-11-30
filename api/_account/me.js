import { route } from '../_lib/http.js';

export default route({
  async GET({ user }) { return { id: user.id, username: user.username, name: user.name, role: user.role }; }
});
