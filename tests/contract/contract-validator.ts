import path from 'node:path';
import SwaggerParser from '@apidevtools/swagger-parser';
import OpenAPIResponseValidator from 'openapi-response-validator';

interface DereferencedSpec {
  paths: Record<
    string,
    Record<string, { responses: Record<string, { description?: string; content?: Record<string, unknown> }> }>
  >;
  components?: Record<string, unknown>;
}

let cachedSpec: DereferencedSpec | null = null;

export async function loadContract(): Promise<DereferencedSpec> {
  if (cachedSpec) return cachedSpec;
  const contractPath = path.resolve(process.cwd(), 'specs/001-nuna-coffee-mvp/contracts/openapi.yaml');
  const spec = (await SwaggerParser.dereference(contractPath)) as unknown as DereferencedSpec;
  cachedSpec = spec;
  return spec;
}

export async function validateContractResponse(
  openApiPath: string,
  method: 'get' | 'post' | 'patch' | 'delete',
  status: number,
  body: unknown,
): Promise<string[]> {
  const spec = await loadContract();
  const operation = spec.paths[openApiPath]?.[method];
  if (!operation) return [`No operation ${method.toUpperCase()} ${openApiPath} in contract`];
  const responses: Record<string, { description: string; content?: Record<string, unknown> }> = {};
  for (const [code, response] of Object.entries(operation.responses)) {
    responses[code] = { description: response.description ?? '', content: response.content };
  }
  const validator = new OpenAPIResponseValidator({
    responses,
    components: spec.components,
  } as unknown as ConstructorParameters<typeof OpenAPIResponseValidator>[0]);
  const result = validator.validateResponse(String(status), body);
  if (!result) return [];
  return (result.errors ?? []).map((err: { path?: string; message?: string }) => `${err.path ?? ''} ${err.message ?? ''}`.trim());
}
