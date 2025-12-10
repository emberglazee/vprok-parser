import chalk from 'chalk'
// Force colors to be enabled
chalk.level = 2
// Shortcut for using chalk colors alongside logger
export const { yellow, red, cyan, green } = chalk

export class Logger {
    module: string | undefined
    constructor(module?: string) {
        this.module = module
    }
    error(data: JSONResolvable) {
        console.log(logoutput('err', data, this.module, true))
    }
    warn(data: JSONResolvable) {
        console.log(logoutput('warn', data, this.module, true))
    }
    info(data: JSONResolvable) {
        console.log(logoutput('info', data, this.module, true))
    }
    ok(data: JSONResolvable) {
        console.log(logoutput('ok', data, this.module, true))
    }
}
export function formatDate() {
    const d = new Date()
    const opts: Intl.DateTimeFormatOptions = {
        timeZone: 'Europe/Moscow',
        hour12: false
    }
    return `${d.toLocaleDateString('ru-RU', opts).replace(/\//g, '.')}-${d.toLocaleTimeString('ru-RU', opts).replace(/:/g, '.')}`
}
function logoutput(level: 'err' | 'warn' | 'info' | 'ok', data: JSONResolvable, module?: string, formatting = false) {
    let str = ''
    const displayLevelsColored = {
        'err' : red(' err'),
        'warn': yellow('warn'),
        'info': cyan('info'),
        'ok'  : green('  ok')
    }
    const displayLevels = {
        'err' : ' err',
        'warn': 'warn',
        'info': 'info',
        'ok'  : '  ok'
    }
    if (module) str += `${formatDate()} - ${formatting ? displayLevelsColored[level] : displayLevels[level]}: [${module}]`
    else str += `${formatDate()} - ${formatting ? displayLevelsColored[level] : displayLevels[level]}:`
    if (typeof data === 'string') str += ` ${data}`
    else str += ` ${JSON.stringify(data)}`
    return str
}

export type JSONResolvable = string | number | boolean | { [key: string]: JSONResolvable } | { [key: string]: JSONResolvable }[] | null
