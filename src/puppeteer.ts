import { Logger } from './misc/logger'
const logger = new Logger('Puppeteer')

import puppeteer from 'puppeteer'
import Yargs from 'yargs'
import { hideBin } from 'yargs/helpers'
import { parseProductPage } from './misc/parser'

const argv = Yargs(hideBin(process.argv))
    .option('product-page', {
        alias: 'p',
        type: 'string',
        description: 'Product page URL'
    })
    .option('location', {
        alias: 'l',
        type: 'string',
        description: 'Location string'
    })
    .command(
        '$0 [productPage] [location]',
        'Starts the puppeteer script to parse a product page',
        yargs => {
            yargs
                .positional('productPage', {
                    type: 'string',
                    description: 'Product page URL'
                })
                .positional('location', {
                    type: 'string',
                    description: 'Location string'
                })
        }
    )
    .coerce('productPage', (arg: string | undefined): string => {
        if (!arg && !argv['product-page']) {
            throw new Error('Product page URL is required. Use --product-page or provide as a positional argument.')
        }
        return arg || argv['product-page'] || ''
    })
    .coerce('location', (arg: string | undefined): string => {
        if (!arg && !argv['location']) {
            throw new Error('Location is required. Use --location or provide as a positional argument.')
        }
        return arg || argv['location'] || ''
    })
    .parseSync()

const {  productPage, location } = argv
logger.ok(`Product page: ${productPage}`)
logger.ok(`Location: ${location}`)

logger.info('Launching Puppeteer...')
const browser = await puppeteer.launch({ headless: false })

logger.info('Preparing a page...')
const page = (await browser.pages())[0] ?? await browser.newPage()
await page.setUserAgent({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 YaBrowser/25.10.2.1167 Yowser/2.5 Safari/537.36' })
await page.setViewport({ width: 1920, height: 1080 })

logger.info('Navigating to the product page...')
await page.goto(productPage!, { waitUntil: 'networkidle2' })

try {
    // This extra wait for navigation can be crucial on SPAs where `goto` resolves
    // before the client-side router has finished its initial work.
    await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 5000 })
    logger.ok('Extra navigation wait completed successfully.')
} catch {
    logger.warn('No extra navigation occurred after initial load, proceeding. This is often okay.')
}

try {
    const tooltipSelector = '.Tooltip_root__EMk_3'
    await page.waitForSelector(tooltipSelector, { timeout: 5000 })
    logger.info('Dismissing loyalty card tooltip...')
    await page.click('.Tooltip_closeIcon__skwl0')
    await page.waitForSelector(tooltipSelector, { hidden: true, timeout: 5000 })
    logger.ok('Tooltip dismissed.')
} catch {
    logger.info('No tooltip found or could not be dismissed.')
}

try {
    const cookieSelector = '.CookiesAlert_agreeButton__cJOTA'
    await page.waitForSelector(cookieSelector, { timeout: 5000 })
    logger.info('Cookie policy banner found, accepting...')
    await page.click(cookieSelector)
    await page.waitForSelector(cookieSelector, { hidden: true, timeout: 5000 })
    logger.info('Cookie policy accepted.')
} catch {
    logger.info('Cookie policy banner not found or could not be dismissed.')
}

try {
    logger.info('Attempting to set region...')
    const regionSelector = '.Region_region__6OUBn'
    await page.waitForSelector(regionSelector, { timeout: 5000 })
    const regionTrigger = await page.$(regionSelector)

    if (!regionTrigger) {
        throw new Error('Could not find region selection trigger.')
    }

    const currentRegionText = await page.evaluate(el => el.textContent, regionTrigger)
    if (currentRegionText?.includes(location!)) {
        logger.info(`Region is already set to ${location}.`)
    } else {
        logger.info(`Current region: ${currentRegionText}. Setting to ${location}...`)
        await regionTrigger.click()
        logger.info('Region trigger clicked.')

        const finalLocationButtonSelector = `::-p-xpath(//button[contains(., '${location}')])`
        logger.info(`Waiting for final location button: ${location}`)
        await page.waitForSelector(finalLocationButtonSelector, { timeout: 10000, visible: true })
        const finalButton = await page.$(finalLocationButtonSelector)

        if (finalButton) {
            await finalButton.click()
            await page.waitForNavigation({ waitUntil: 'networkidle2' })
            logger.ok(`Region set to ${location}.`)
        } else {
            throw new Error(`Could not find final location button: ${location}`)
        }
    }
} catch (e) {
    logger.error(`Could not set region: ${e instanceof Error ? e.message : String(e)}`)
}

logger.info('Taking a screenshot...')
await page.screenshot({ path: 'screenshot.jpg', type: 'jpeg' })

const content = await page.content()

await parseProductPage(content)

// --- Uncomment the following when need to debug ---
// import { writeFile } from 'fs/promises'
// logger.info('Saving page content...')
// await writeFile('vprok.html', content)

logger.info('Closing browser...')
await browser.close()

logger.ok('Done.')
