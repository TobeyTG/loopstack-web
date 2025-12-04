import { Injectable, Logger } from '@nestjs/common';
import * as TurndownService from 'turndown';
import { URL } from 'url';

export interface MarkdownConversionResult {
  markdown: string;
  originalUrl: string;
  timestamp: Date;
}

@Injectable()
export class HtmlToMarkdownService {
  private readonly logger = new Logger(HtmlToMarkdownService.name);

  private defaultOptions: TurndownService.Options = {
    headingStyle: 'atx',
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    fence: '```',
    emDelimiter: '*',
    strongDelimiter: '**',
    linkStyle: 'inlined',
    linkReferenceStyle: 'full',
  };

  private resolveUrl(url: string, base: string): string {
    try {
      return new URL(url, base).href;
    } catch {
      return url;
    }
  }

  private setupTurndownRules(
    turndownService: TurndownService,
    baseUrl: string,
  ) {
    turndownService.remove(['script', 'style', 'noscript']);

    // Reset rules for each conversion
    turndownService.addRule('preserveLinks', {
      filter: 'a',
      replacement: (content, node: any) => {
        const href = node.getAttribute('href');
        if (!href) return content;

        const absoluteUrl = this.resolveUrl(href, baseUrl);
        return `[${content}](${absoluteUrl})`;
      },
    });

    turndownService.addRule('images', {
      filter: 'img',
      replacement: (content, node: any) => {
        const src = node.getAttribute('src');
        const alt = node.getAttribute('alt') || '';
        if (!src) return '';

        const absoluteUrl = this.resolveUrl(src, baseUrl);
        return `![${alt}](${absoluteUrl})`;
      },
    });
  }

  public convertHtmlToMarkdown(
    htmlContent: string,
    baseUrl: string,
    options?: Partial<TurndownService.Options>,
  ): MarkdownConversionResult {
    const turndownService = new TurndownService({
      ...this.defaultOptions,
      ...(options ?? {}),
    });

    this.setupTurndownRules(turndownService, baseUrl);

    try {
      const markdown = turndownService.turndown(htmlContent);

      this.logger.log(
        `Successfully converted HTML to Markdown with custom options for: ${baseUrl}`,
      );

      return {
        markdown,
        originalUrl: baseUrl,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(
        `Failed to convert HTML to Markdown for ${baseUrl}:`,
        error,
      );
      throw error;
    }
  }
}
