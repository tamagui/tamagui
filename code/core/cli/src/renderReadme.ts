import { Marked } from 'marked'
import { markedTerminal } from 'marked-terminal'

const readmeParser = new Marked(markedTerminal())

export function renderPackageReadme(readme: string) {
  return readmeParser.parse(readme, { async: false })
}
