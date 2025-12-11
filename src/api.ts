import { Logger } from './misc/logger'
const logger = new Logger('API')

import puppeteer, { Page } from 'puppeteer'
import yargs from 'yargs'
import { hideBin } from 'yargs/helpers'
import { writeFile } from 'fs/promises'

const outputFile = './products-api.txt'

const argv = await yargs(hideBin(process.argv))
    .option('category-page', {
        alias: 'c',
        type: 'string',
        description: 'Category page URL'
    })
    .command(
        '$0 [categoryPage]',
        'Starts the puppeteer script to parse a category page',
        yargs => {
            yargs.positional('categoryPage', {
                type: 'string',
                description: 'Category page URL'
            })
        }
    )
    .coerce('categoryPage', (arg: string | undefined): string => {
        if (!arg && !argv['category-page']) {
            throw new Error('Category page URL is required. Use --category-page or provide as a positional argument.')
        }
        return arg || argv['category-page'] || ''
    })
    .parse()

const { categoryPage } = argv
logger.ok(`Category page: ${categoryPage}`)

const browser = await puppeteer.launch({ headless: false })
const page: Page = (await browser.pages())[0] ?? await browser.newPage()
await page.setViewport({ width: 1920, height: 1080 })

logger.info('Going to category page...')
await page.goto(categoryPage!, { waitUntil: 'networkidle2' })

try {
    logger.info('Checking for and closing cookie banner...')
    const cookieButtonSelector = 'button.Button_button__4_gAc.Button_size_S__lIAnj'
    await page.waitForSelector(cookieButtonSelector, { timeout: 5000 })
    await page.click(cookieButtonSelector)
    logger.ok('Cookie banner closed.')
} catch {
    logger.warn('Cookie banner not found or could not be closed.')
}

try {
    logger.info('Checking for and closing app promo popup...')
    const appPopupCloseSelector = '.MobileAppAlert_close__1B3au'
    await page.waitForSelector(appPopupCloseSelector, { timeout: 5000 })
    await page.click(appPopupCloseSelector)
    logger.ok('App promo popup closed.')
} catch {
    logger.warn('App promo popup not found or could not be closed.')
}

logger.info('Extracting product IDs from the page...')
const productIds = await page.$$eval('article a[href*="/product/"]', links => {
    const ids = links.map(link => {
        const href = link.getAttribute('href')
        if (!href) return null
        const match = href.match(/--(\d+)$/)
        return match ? match[1] : null
    })
    // Filter out nulls and remove duplicates
    return [...new Set(ids.filter(id => id !== null) as string[])]
})

logger.ok(`Found ${productIds.length} unique product IDs.`)

let outputString = ''

for (const id of productIds) {
    const url = `https://www.vprok.ru/web/api/v1/productQuickView/${id}`
    logger.info(`Fetching data for product ID: ${id} from within the browser...`)

    try {
        const product = await page.evaluate(async url => {
            const response = await fetch(url)
            return await response.json()
        }, url)

        if (product && product.name) {
            outputString += `Название товара: ${product.name}\n`
            outputString += `Ссылка на страницу товара: https://www.vprok.ru${product.url}\n`
            outputString += `Рейтинг: ${product.reviews?.rating || 'N/A'}\n`
            outputString += `Количество отзывов: ${product.reviews?.numberOfReviews || 0}\n`
            outputString += `Цена: ${product.price}\n`
            outputString += `Акционная цена: ${product.price || 'N/A'}\n`
            outputString += `Цена до акции: ${product.oldPrice || 'N/A'}\n`
            outputString += `Размер скидки: ${product.discountPercent ? `${product.discountPercent}%` : 'N/A'}\n`
            outputString += '\n'
        } else {
            logger.warn(`No product data found for ID: ${id}. Response: ${JSON.stringify(product)}`)
        }
    } catch (error) {
        logger.error(`Failed to fetch data for product ID ${id}. Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
}

await browser.close()
logger.ok('Browser closed.')

await writeFile(outputFile, outputString)
logger.ok(`Scraping finished. Data written to ${outputFile}.`)
