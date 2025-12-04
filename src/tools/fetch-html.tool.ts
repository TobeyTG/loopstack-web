import { BlockConfig, HandlerCallResult } from '@loopstack/common';
import { TemplateExpression } from '@loopstack/contracts/schemas';
import { z } from 'zod';
import { Tool } from '@loopstack/core';
import {
  FetchHtmlService,
} from '../services/fetch-html.service';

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
      'Fetches HTML content from a URL using Puppeteer. Supports waiting for selectors, custom user agents, viewport sizes, and content extraction.',
  },
  properties: propertiesSchema,
  configSchema: configSchema,
})
export class FetchHtmlTool extends Tool {
  constructor(private fetchHtmlService: FetchHtmlService) {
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

    const result = await this.fetchHtmlService.retryOperation(
      () => this.fetchHtmlService.getHtmlContent(url, options),
      url,
    );

    console.log('FetchHtmlTool executed for URL:', result);
    return {
      data: result,
    };
  }
}
