import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import * as puppeteer from 'puppeteer';
import { Browser, Page } from 'puppeteer';

export interface FetchHtmlOptions {
  waitForSelector?: string;
  waitTime?: number;
  userAgent?: string;
  viewport?: {
    width: number;
    height: number;
  };
  contentSelector?: string;
}

export interface HtmlContentResult {
  url: string;
  title: string;
  content: string;
  links: string[];
  timestamp: Date;
  status: 'success' | 'error';
  error?: string;
}

@Injectable()
export class FetchHtmlService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(FetchHtmlService.name);
  private browser!: Browser;

  async onModuleInit() {
    await this.initializeBrowser();
  }

  async onModuleDestroy() {
    if (this.browser) {
      await this.browser.close();
    }
  }

  private async initializeBrowser() {
    try {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          '--disable-gpu',
        ],
      });
      this.logger.log('Browser initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize browser', error);
      throw error;
    }
  }

  async createPage(): Promise<Page> {
    return this.browser.newPage();
  }

  async getHtmlContent(
    url: string,
    options: FetchHtmlOptions = {},
  ): Promise<HtmlContentResult> {
    const page = await this.createPage();

    try {
      if (options.userAgent) {
        await page.setUserAgent(options.userAgent);
      }

      if (options.viewport) {
        await page.setViewport(options.viewport);
      }

      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

      if (options.waitForSelector) {
        await page.waitForSelector(options.waitForSelector, { timeout: 10000 });
      }

      if (options.waitTime) {
        await new Promise((resolve) => setTimeout(resolve, options.waitTime));
      }

      const title = await page.title();

      const content = await page.evaluate((selector) => {
        if (selector) {
          const element = document.querySelector(selector);
          return element ? element.innerHTML : '';
        }
        return document.body.innerHTML;
      }, options.contentSelector);

      const links = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a[href]'))
          .map((a) => (a as HTMLAnchorElement).href)
          .filter((href) => href.startsWith('http'));
      });

      await page.close();
      console.log('Fetched content from', url);
      console.log('Title:', title);
      console.log('Number of links found:', links.length);
      console.log('Content length:', content.length);
      console.log('---');

      return {
        url,
        title,
        content,
        links,
        timestamp: new Date(),
        status: 'success',
      };
    } catch (error) {
      await page.close();
      this.logger.error(`Failed to fetch HTML from ${url}`, error);

      return {
        url,
        title: '',
        content: '',
        links: [],
        timestamp: new Date(),
        status: 'error',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async retryOperation<T>(
    operation: () => Promise<T>,
    url: string,
    maxRetries: number = 3,
  ): Promise<T> {
    let attempt = 0;
    while (attempt < maxRetries) {
      try {
        return await operation();
      } catch (error) {
        attempt++;
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        this.logger.warn(`Attempt ${attempt} failed for ${url}:`, errorMessage);

        if (attempt >= maxRetries) {
          this.logger.error(`All ${maxRetries} attempts failed for ${url}`);
          return {
            url,
            title: '',
            content: '',
            links: [],
            timestamp: new Date(),
            status: 'error',
            error: errorMessage,
          } as T;
        }

        await new Promise((resolve) =>
          setTimeout(resolve, Math.pow(2, attempt) * 1000),
        );
      }
    }
    throw new Error(`Retry operation failed after ${maxRetries} attempts`);
  }
}
