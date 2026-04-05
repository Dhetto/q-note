export type ServiceResponse<T> = {
  success: boolean;
  data: T | null;
  error: string | null;
};

export function successResponse<T>(data: T): ServiceResponse<T> {
  return {
    success: true,
    data,
    error: null,
  };
}

export function failureResponse(error: unknown): ServiceResponse<null> {
  return {
    success: false,
    data: null,
    error: error instanceof Error ? error.message : String(error || "Unknown error"),
  };
}

export async function wrapServiceCall<T>(
  operation: () => Promise<{ data: T; error: { message?: string } | null }>,
): Promise<ServiceResponse<T>> {
  try {
    const { data, error } = await operation();

    if (error) {
      return {
        success: false,
        data: null,
        error: error.message || "Unknown error",
      };
    }

    return successResponse(data);
  } catch (error) {
    return failureResponse(error);
  }
}

export async function wrapCountCall(
  operation: () => Promise<{ count: number | null; error: { message?: string } | null }>,
): Promise<ServiceResponse<number>> {
  try {
    const { count, error } = await operation();

    if (error) {
      return {
        success: false,
        data: null,
        error: error.message || "Unknown error",
      };
    }

    return successResponse(count ?? 0);
  } catch (error) {
    return failureResponse(error);
  }
}
