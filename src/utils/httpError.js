const parserErrors = new Map([
  ["entity.parse.failed", [400, "Request body is not valid JSON"]],
  ["entity.too.large", [413, "Request body is too large"]],
  ["encoding.unsupported", [415, "Unsupported request body encoding or charset"]],
  ["charset.unsupported", [415, "Unsupported request body encoding or charset"]],
  ["request.aborted", [400, "Request body was interrupted"]],
  ["request.size.invalid", [400, "Request body length is invalid"]],
  ["parameters.too.many", [413, "Too many request parameters"]],
]);

function describeHttpError(error) {
  const parser = parserErrors.get(error?.type);
  if (parser) return { status: parser[0], message: parser[1] };
  // Some middleware sets statusCode instead of status.
  const status = error?.status ?? error?.statusCode;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return { status, message: "Request could not be processed" };
  }
  return { status: 500, message: "Internal server error" };
}
module.exports = { describeHttpError };
