import { BlockConfig, HandlerCallResult } from '@loopstack/common';
import { TemplateExpression } from '@loopstack/contracts/schemas';
import { z } from 'zod';
import { Tool } from '@loopstack/core';
import { HtmlToMarkdownService } from '../services/html-to-markdown.service';

const propertiesSchema = z
  .object({
    html: z.string(),
    url: z.string().url(),
  })
  .strict();

const StringOrTemplateExpression = z.union([TemplateExpression, z.string()]);

const configSchema = z
  .object({
    html: StringOrTemplateExpression,
    url: StringOrTemplateExpression,
  })
  .strict();

@BlockConfig({
  config: {
    description:
      'Converts HTML content to Markdown format with proper link resolution',
  },
  properties: propertiesSchema,
  configSchema: configSchema,
})
export class HtmlToMarkdownTool extends Tool {
  constructor(private htmlToMarkdownService: HtmlToMarkdownService) {
    super();
  }

  async execute(): Promise<HandlerCallResult> {
    const { html, url } = this.args;

    const result = this.htmlToMarkdownService.convertHtmlToMarkdown(html, url);

    return {
      data: result,
    };
  }
}
