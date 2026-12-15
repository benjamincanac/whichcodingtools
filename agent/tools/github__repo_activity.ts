import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { REPO_NAME, repoActivity } from '../lib/github'
import { isTrustedAuthor } from '../lib/trust'

export default defineTool({
  description: 'Archive state, last push and latest release of public GitHub repositories, by `owner/name`. Use it on the `license.repo` or `links.repo` of the tools you are checking: an archived repository, or one with no push and no release in six months, is a sign the product stopped. github.com pages are closed to the sandbox, so this is the way to read them. A repository GitHub does not know comes back with `found: false`, and a renamed one with its new name in `canonical`.',
  inputSchema: z.object({
    repos: z.array(z.string().regex(REPO_NAME)).min(1).max(100).describe('Repositories as `owner/name`, up to 100 in one call. Batch them: one call covers the whole corpus.')
  }),
  async execute({ repos }, ctx) {
    if (!isTrustedAuthor(ctx.session.auth)) throw new Error('This turn may not read repositories.')
    return { repos: await repoActivity(repos) }
  }
})
