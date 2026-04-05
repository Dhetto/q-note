import { curriculumService } from "../services/curriculumService.js";

function ok(response, data, status = 200) {
  return response.status(status).json({ success: true, data, error: null });
}

function fail(response, error, status = 500) {
  return response.status(status).json({
    success: false,
    data: null,
    error: error?.message || String(error),
  });
}

function requireId(value, label) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function requireText(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} is required.`);
  }

  return value.trim();
}

function requireLevel(value, label) {
  const numericValue = typeof value === "number" ? value : Number(String(value ?? "").trim());
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    throw new Error(`${label} is required.`);
  }

  return numericValue;
}

function normalizeCode(value) {
  return requireText(value, "Program code")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function normalizeKey(value) {
  return requireText(value, "Name")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export const curriculumController = {
  async listCurriculum(_request, response) {
    const result = await curriculumService.listCurriculum();
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },

  async createProgram(request, response) {
    try {
      const nameEn = requireText(request.body?.name_en, "Program name (EN)");
      const payload = {
        code: normalizeCode(nameEn),
        name_id: requireText(request.body?.name_id, "Program name (ID)"),
        name_en: nameEn,
        name_ar: request.body?.name_ar?.trim?.() || nameEn,
        level: requireLevel(request.body?.level, "Program level"),
      };
      const result = await curriculumService.createProgram(payload);
      return result.success ? ok(response, result.data, 201) : fail(response, new Error(result.error));
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async updateProgram(request, response) {
    try {
      const id = requireId(request.params?.id, "Program id");
      if (!id) throw new Error("Program id is required.");

      const nameEn = requireText(request.body?.name_en, "Program name (EN)");
      const payload = {
        code: normalizeCode(nameEn),
        name_id: requireText(request.body?.name_id, "Program name (ID)"),
        name_en: nameEn,
        name_ar: request.body?.name_ar?.trim?.() || nameEn,
        level: requireLevel(request.body?.level, "Program level"),
      };
      const result = await curriculumService.updateProgram(id, payload);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async deleteProgram(request, response) {
    const id = requireId(request.params?.id, "Program id");
    if (!id) return fail(response, new Error("Program id is required."), 400);

    const result = await curriculumService.deleteProgram(id);
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },

  async createLevel(request, response) {
    try {
      const payload = {
        level_code: requireText(request.body?.level_code, "Level code"),
        order_index: request.body?.order_index ?? 0,
        program_id: requireText(request.body?.program_id, "Program"),
      };
      const result = await curriculumService.createLevel(payload);
      return result.success ? ok(response, result.data, 201) : fail(response, new Error(result.error));
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async updateLevel(request, response) {
    try {
      const id = requireId(request.params?.id, "Level id");
      if (!id) throw new Error("Level id is required.");

      const payload = {
        level_code: requireText(request.body?.level_code, "Level code"),
        order_index: request.body?.order_index ?? 0,
        program_id: requireText(request.body?.program_id, "Program"),
      };
      const result = await curriculumService.updateLevel(id, payload);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async deleteLevel(request, response) {
    const id = requireId(request.params?.id, "Level id");
    if (!id) return fail(response, new Error("Level id is required."), 400);

    const result = await curriculumService.deleteLevel(id);
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },

  async createModule(request, response) {
    try {
      const nameEn = requireText(request.body?.name_en, "Module name (EN)");
      const payload = {
        key: normalizeKey(nameEn),
        name_id: requireText(request.body?.name_id, "Module name (ID)"),
        name_en: nameEn,
        name_ar: request.body?.name_ar?.trim?.() || nameEn,
        alias: requireText(request.body?.alias, "Module alias"),
        level: requireLevel(request.body?.level, "Module level"),
        program_id: requireText(request.body?.program_id, "Program"),
      };
      const result = await curriculumService.createModule(payload);
      return result.success ? ok(response, result.data, 201) : fail(response, new Error(result.error));
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async updateModule(request, response) {
    try {
      const id = requireId(request.params?.id, "Module id");
      if (!id) throw new Error("Module id is required.");

      const nameEn = requireText(request.body?.name_en, "Module name (EN)");
      const payload = {
        key: normalizeKey(nameEn),
        name_id: requireText(request.body?.name_id, "Module name (ID)"),
        name_en: nameEn,
        name_ar: request.body?.name_ar?.trim?.() || nameEn,
        alias: requireText(request.body?.alias, "Module alias"),
        level: requireLevel(request.body?.level, "Module level"),
        program_id: requireText(request.body?.program_id, "Program"),
      };
      const result = await curriculumService.updateModule(id, payload);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async deleteModule(request, response) {
    const id = requireId(request.params?.id, "Module id");
    if (!id) return fail(response, new Error("Module id is required."), 400);

    const result = await curriculumService.deleteModule(id);
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },

  async listTopics(request, response) {
    const publishedOnly = request.query?.published === "true";
    const result = await curriculumService.listTopics({ publishedOnly });
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },

  async createTopic(request, response) {
    try {
      const nameEn = requireText(request.body?.name_en, "Topic name (EN)");
      const payload = {
        key: normalizeKey(nameEn),
        name_id: requireText(request.body?.name_id, "Topic name (ID)"),
        name_en: nameEn,
        name_ar: request.body?.name_ar?.trim?.() || nameEn,
        alias: request.body?.alias ?? null,
        module_id: requireText(request.body?.module_id, "Module"),
      };
      const result = await curriculumService.createTopic(payload);
      return result.success ? ok(response, result.data, 201) : fail(response, new Error(result.error));
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async updateTopic(request, response) {
    try {
      const id = requireId(request.params?.id, "Topic id");
      if (!id) throw new Error("Topic id is required.");

      const nameEn = requireText(request.body?.name_en, "Topic name (EN)");
      const payload = {
        key: normalizeKey(nameEn),
        name_id: requireText(request.body?.name_id, "Topic name (ID)"),
        name_en: nameEn,
        name_ar: request.body?.name_ar?.trim?.() || nameEn,
        alias: request.body?.alias ?? null,
        module_id: requireText(request.body?.module_id, "Module"),
      };
      const result = await curriculumService.updateTopic(id, payload);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async deleteTopic(request, response) {
    const id = requireId(request.params?.id, "Topic id");
    if (!id) return fail(response, new Error("Topic id is required."), 400);

    const result = await curriculumService.deleteTopic(id);
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },

  async listSubTopics(_request, response) {
    const result = await curriculumService.listSubTopics();
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },

  async createSubTopic(request, response) {
    try {
      const payload = {
        key: requireText(request.body?.key, "Sub-topic key"),
        name_id: requireText(request.body?.name_id, "Sub-topic name (ID)"),
        name_en: requireText(request.body?.name_en, "Sub-topic name (EN)"),
        name_ar: requireText(request.body?.name_ar, "Sub-topic name (AR)"),
        alias: requireText(request.body?.alias, "Sub-topic alias"),
        order_index: request.body?.order_index ?? 0,
        topic_id: requireText(request.body?.topic_id, "Topic"),
      };
      const result = await curriculumService.createSubTopic(payload);
      return result.success ? ok(response, result.data, 201) : fail(response, new Error(result.error));
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async updateSubTopic(request, response) {
    try {
      const id = requireId(request.params?.id, "Sub-topic id");
      if (!id) throw new Error("Sub-topic id is required.");

      const payload = {
        key: requireText(request.body?.key, "Sub-topic key"),
        name_id: requireText(request.body?.name_id, "Sub-topic name (ID)"),
        name_en: requireText(request.body?.name_en, "Sub-topic name (EN)"),
        name_ar: requireText(request.body?.name_ar, "Sub-topic name (AR)"),
        alias: requireText(request.body?.alias, "Sub-topic alias"),
        order_index: request.body?.order_index ?? 0,
        topic_id: requireText(request.body?.topic_id, "Topic"),
      };
      const result = await curriculumService.updateSubTopic(id, payload);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async deleteSubTopic(request, response) {
    const id = requireId(request.params?.id, "Sub-topic id");
    if (!id) return fail(response, new Error("Sub-topic id is required."), 400);

    const result = await curriculumService.deleteSubTopic(id);
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },

  async listStudentTopics(_request, response) {
    const result = await curriculumService.listStudentTopics();
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },

  async listTopicRelatedCorrections(request, response) {
    const moduleId = requireId(request.query?.moduleId, "Module id");
    if (!moduleId) {
      return fail(response, new Error("moduleId is required."), 400);
    }

    const result = await curriculumService.listTopicRelatedCorrections({
      moduleId,
      category: request.query?.category || null,
    });
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },
};
