import { Logger } from '../misc/logger'
const logger = new Logger('Puppeteer')

import puppeteer from 'puppeteer'
import { writeFile } from 'fs/promises'

logger.info('Launching Puppeteer...')
const browser = await puppeteer.launch({ headless: false })

logger.info('Preparing a page...')
const page = (await browser.pages())[0] ?? await browser.newPage()
await page.setViewport({ width: 1280, height: 800 })

logger.info('Navigating to vprok.ru...')
await page.goto('https://www.vprok.ru/', { waitUntil: 'networkidle2' })

logger.info('Taking a screenshot...')
await page.screenshot({ path: 'vprok.png', fullPage: true })

logger.info('Saving page content...')
const content = await page.content()
await writeFile('vprok.html', content)

logger.info('Closing browser...')
await browser.close()

logger.ok('Done.')
