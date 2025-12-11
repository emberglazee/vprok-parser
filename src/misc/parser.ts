
import * as cheerio from 'cheerio'
import { writeFile } from 'fs/promises'
import { Logger } from './logger'

const logger = new Logger('Parser')

export async function parseProductPage(htmlContent: string) {
    logger.info('Parsing from memory...')
    const $ = cheerio.load(htmlContent)

    const priceSelector = '.ProductPage_buyBlockDesktop__PIIyz > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > span:nth-child(2)'
    const priceOldSelector = '.ProductPage_buyBlockDesktop__PIIyz > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > div:nth-child(1) > span:nth-child(1)'
    const ratingSelector = '.ActionsRow_stars__EKt42'
    const reviewCountSelector = '.ActionsRow_reviews__AfSj_'

    const price = $(priceSelector).first().text().replace(',', '.').replace(/[^0-9.]/g, '')
    const priceOld = $(priceOldSelector).first().text().replace(',', '.').replace(/[^0-9.]/g, '')
    const rating = $(ratingSelector).first().text().replace(/[^0-9.]/g, '')
    const reviewCount = $(reviewCountSelector).first().text().replace(/[^0-9]/g, '')

    const output = `price=${price}
priceOld=${priceOld}
rating=${rating}
reviewCount=${reviewCount}
`
    await writeFile('product.txt', output)
    logger.ok('Parsing complete. Results saved to product.txt')
}
