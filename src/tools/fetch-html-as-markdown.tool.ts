import { BlockConfig, HandlerCallResult } from '@loopstack/common';
import { TemplateExpression } from '@loopstack/contracts/schemas';
import { z } from 'zod';
import { Tool } from '@loopstack/core';
import { FetchHtmlService } from '../services/fetch-html.service';
import { HtmlToMarkdownService } from '../services/html-to-markdown.service';

const propertiesSchema = z
  .object({
    url: z.string().url(),
    waitForSelector: z.string().optional(),
    waitTime: z.number().optional(),
    userAgent: z.string().optional(),
    viewport: z
      .object({
        width: z.number(),
        height: z.number(),
      })
      .optional(),
    contentSelector: z.string().optional(),
  })
  .strict();

const StringOrTemplateExpression = z.union([TemplateExpression, z.string()]);

const NumberOrTemplateExpression = z.union([TemplateExpression, z.number()]);

const ObjectOrTemplateExpression = z.union([
  TemplateExpression,
  z.object({
    width: NumberOrTemplateExpression,
    height: NumberOrTemplateExpression,
  }),
]);

const configSchema = z
  .object({
    url: StringOrTemplateExpression,
    waitForSelector: StringOrTemplateExpression.optional(),
    waitTime: NumberOrTemplateExpression.optional(),
    userAgent: StringOrTemplateExpression.optional(),
    viewport: ObjectOrTemplateExpression.optional(),
    contentSelector: StringOrTemplateExpression.optional(),
  })
  .strict();

@BlockConfig({
  config: {
    description:
      'Fetches HTML content from a URL and converts it to Markdown format in one step',
  },
  properties: propertiesSchema,
  configSchema: configSchema,
})
export class FetchHtmlAsMarkdownTool extends Tool {
  constructor(
    private fetchHtmlService: FetchHtmlService,
    private htmlToMarkdownService: HtmlToMarkdownService,
  ) {
    super();
  }

  async execute(): Promise<HandlerCallResult> {
    const {
      url,
      waitForSelector,
      waitTime,
      userAgent,
      viewport,
      contentSelector,
    } = this.args;

    const options = {
      waitForSelector,
      waitTime,
      userAgent,
      viewport,
      contentSelector,
    };

    const htmlResult = (await this.fetchHtmlService.getHtmlContent(
      url,
      options,
    ))!;

    const markdownResult = this.htmlToMarkdownService.convertHtmlToMarkdown(
      htmlResult.content,
      htmlResult.url,
    );

    return {
      data: {
        url: htmlResult.url,
        title: htmlResult.title,
        markdown: markdownResult.markdown,
        links: htmlResult.links,
        timestamp: markdownResult.timestamp,
        status: htmlResult.status,
      },
    };
  }
}
