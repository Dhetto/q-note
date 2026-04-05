import { failureResponse, successResponse } from "@/services/serviceResponse";

export const realtimeService = {
  createChannel(_name: string, _config?: unknown) {
    try {
      const channel = {
        subscribe() {
          return this;
        },
        unsubscribe() {
          return this;
        },
      };

      return successResponse(channel);
    } catch (error) {
      return failureResponse(error);
    }
  },

  removeChannel(_channel: unknown) {
    try {
      return successResponse(true);
    } catch (error) {
      return failureResponse(error);
    }
  },
};
