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

try {
	const h1Text = await page.$eval('h1', el => el.textContent)
	logger.info(`Found h1: ${h1Text}`)
	if (h1Text?.includes('Выполняется проверка')) {
		logger.warn('Verification page detected, waiting for navigation...')
		await page.waitForNavigation({ waitUntil: 'networkidle2' })
		logger.info('Navigated to the main page.')
	}
} catch (err) {
	logger.error(`Error: ${err instanceof Error ? err.message : String(err)}`)
}

logger.info('Taking a screenshot...')
await page.screenshot({ path: 'vprok.png', fullPage: true })

logger.info('Saving page content...')
const content = await page.content()
await writeFile('vprok.html', content)

logger.info('Closing browser...')
await browser.close()

logger.ok('Done.')
