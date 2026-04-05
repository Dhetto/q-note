import { supabase } from "../config/supabaseClient.js";

function failResult(error) {
  console.error("ERROR DETAILS:", error);
  return {
    success: false,
    data: null,
    error: error?.message || String(error),
  };
}

async function runQuery(query) {
  try {
    const result = await query;

    if (result?.error) {
      return failResult(result.error);
    }

    return {
      success: true,
      data: result.data ?? null,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

function normalizeText(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

function normalizeLevelValue(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function normalizeProgramRow(row) {
  return {
    ...row,
    alias: normalizeText(row.alias),
    level: normalizeLevelValue(row.level),
  };
}

function normalizeLevelRow(row) {
  return {
    ...row,
    level_code: String(row.level_code ?? row.name ?? ""),
    order_index: Number(row.order_index ?? row.sort_order ?? 0),
    name: String(row.level_code ?? row.name ?? ""),
    sort_order: Number(row.order_index ?? row.sort_order ?? 0),
  };
}

function normalizeModuleRow(row, levelsById = new Map()) {
  const level = levelsById.get(row.level_id) ?? null;

  return {
    ...row,
    key: row.key ?? row.module_key ?? null,
    alias: normalizeText(row.alias),
    order_index: Number(row.order_index ?? row.sort_order ?? 0),
    sort_order: Number(row.order_index ?? row.sort_order ?? 0),
    name: row.name_en ?? row.name_id ?? row.name_ar ?? row.name ?? "Untitled Module",
    module_key: row.key ?? row.module_key ?? null,
    program_id: row.program_id ?? level?.program_id ?? null,
    level_code: level?.level_code ?? null,
    level: normalizeLevelValue(row.level ?? level?.level_code),
  };
}

function normalizeTopicRow(row, modulesById = new Map()) {
  const module = modulesById.get(row.module_id) ?? null;

  return {
    ...row,
    key: row.key ?? null,
    alias: normalizeText(row.alias),
    order_index: Number(row.order_index ?? row.sort_order ?? 0),
    sort_order: Number(row.order_index ?? row.sort_order ?? 0),
    topic_name: row.name_en ?? row.name_id ?? row.name_ar ?? row.topic_name ?? "Untitled Topic",
    name: row.name_en ?? row.name_id ?? row.name_ar ?? row.topic_name ?? "Untitled Topic",
    level_id: module?.level_id ?? null,
    program_id: module?.program_id ?? null,
  };
}

function normalizeSubTopicRow(row, topicsById = new Map()) {
  const topic = topicsById.get(row.topic_id) ?? null;

  return {
    ...row,
    key: row.key ?? null,
    alias: normalizeText(row.alias),
    order_index: Number(row.order_index ?? row.sort_order ?? 0),
    sort_order: Number(row.order_index ?? row.sort_order ?? 0),
    name: row.name_en ?? row.name_id ?? row.name_ar ?? "Untitled Sub-Topic",
    topic_id: row.topic_id,
    module_id: topic?.module_id ?? null,
    level_id: topic?.level_id ?? null,
    program_id: topic?.program_id ?? null,
  };
}

async function ensureProgramExists(programId) {
  const result = await runQuery(
    supabase
      .from("programs")
      .select("id, code, name_id, name_en, name_ar, alias")
      .eq("id", programId)
      .single(),
  );

  if (!result.success || !result.data) {
    return {
      success: false,
      data: null,
      error: `Program ${programId} was not found.`,
    };
  }

  return {
    ...result,
    data: normalizeProgramRow(result.data),
  };
}

async function ensureLevelExists(levelId) {
  const result = await runQuery(
    supabase
      .from("levels")
      .select("id, program_id, level_code, order_index")
      .eq("id", levelId)
      .single(),
  );

  if (!result.success || !result.data) {
    return {
      success: false,
      data: null,
      error: `Level ${levelId} was not found.`,
    };
  }

  return {
    ...result,
    data: normalizeLevelRow(result.data),
  };
}

async function ensureLevelForProgram(programId, levelValue) {
  const normalizedLevel = String(levelValue);
  const existingLevel = await runQuery(
    supabase
      .from("levels")
      .select("id, program_id, level_code, order_index")
      .eq("program_id", programId)
      .eq("level_code", normalizedLevel)
      .maybeSingle(),
  );

  if (!existingLevel.success) {
    return existingLevel;
  }

  if (existingLevel.data) {
    return {
      success: true,
      data: normalizeLevelRow(existingLevel.data),
      error: null,
    };
  }

  const createdLevel = await runQuery(
    supabase
      .from("levels")
      .insert({
        program_id: programId,
        level_code: normalizedLevel,
        order_index: Math.round(levelValue * 10),
      })
      .select("id, program_id, level_code, order_index")
      .single(),
  );

  if (!createdLevel.success) {
    return createdLevel;
  }

  return {
    success: true,
    data: normalizeLevelRow(createdLevel.data),
    error: null,
  };
}

async function ensureLevelMatchesProgram(levelId, programId) {
  const result = await ensureLevelExists(levelId);

  if (!result.success) {
    return result;
  }

  if (result.data.program_id !== programId) {
    return {
      success: false,
      data: null,
      error: "Selected level does not belong to the selected program.",
    };
  }

  return result;
}

async function ensureModuleExists(moduleId) {
  const [moduleResult, levelsResult] = await Promise.all([
    runQuery(
      supabase
        .from("modules")
        .select("id, program_id, level_id, key, module_key, name_en, name_id, name_ar, alias, order_index, sort_order")
        .eq("id", moduleId)
        .single(),
    ),
    runQuery(supabase.from("levels").select("id, program_id, level_code, order_index")),
  ]);

  if (!moduleResult.success || !moduleResult.data) {
    return {
      success: false,
      data: null,
      error: `Module ${moduleId} was not found.`,
    };
  }

  if (!levelsResult.success) {
    return levelsResult;
  }

  const levelsById = new Map((levelsResult.data ?? []).map((row) => [row.id, normalizeLevelRow(row)]));

  return {
    success: true,
    data: normalizeModuleRow(moduleResult.data, levelsById),
    error: null,
  };
}

function buildCurriculumTree(programRows, levelRows, moduleRows, topicRows) {
  const programs = programRows.map((row) => normalizeProgramRow(row));
  const levels = levelRows.map((row) => normalizeLevelRow(row));

  const levelsById = new Map(levels.map((row) => [row.id, row]));
  const modules = moduleRows.map((row) => normalizeModuleRow(row, levelsById));
  const modulesById = new Map(modules.map((row) => [row.id, row]));
  const topics = topicRows.map((row) => normalizeTopicRow(row, modulesById));

  const topicsById = new Map(topics.map((row) => [row.id, row]));
  const subTopicRows = [];
  const subTopicsByTopicId = subTopicRows.reduce((acc, subTopic) => {
    if (!acc.has(subTopic.topic_id)) {
      acc.set(subTopic.topic_id, []);
    }

    acc.get(subTopic.topic_id).push(subTopic);
    return acc;
  }, new Map());

  const topicsByModuleId = topics.reduce((acc, topic) => {
    if (!acc.has(topic.module_id)) {
      acc.set(topic.module_id, []);
    }

    acc.get(topic.module_id).push({
      ...topic,
      sub_topics: (subTopicsByTopicId.get(topic.id) ?? []).sort((a, b) => a.order_index - b.order_index),
    });
    return acc;
  }, new Map());

  const modulesByLevelId = modules.reduce((acc, module) => {
    if (!acc.has(module.level_id)) {
      acc.set(module.level_id, []);
    }

    acc.get(module.level_id).push({
      ...module,
      topics: (topicsByModuleId.get(module.id) ?? []).sort((a, b) => a.order_index - b.order_index),
    });
    return acc;
  }, new Map());

  const levelsByProgramId = levels.reduce((acc, level) => {
    if (!acc.has(level.program_id)) {
      acc.set(level.program_id, []);
    }

    acc.get(level.program_id).push({
      ...level,
      modules: (modulesByLevelId.get(level.id) ?? []).sort((a, b) => a.order_index - b.order_index),
    });
    return acc;
  }, new Map());

  return programs.map((program) => ({
    ...program,
    levels: (levelsByProgramId.get(program.id) ?? []).sort((a, b) => a.order_index - b.order_index),
  }));
}

function buildCurriculumTreeWithSubTopics(programRows, levelRows, moduleRows, topicRows, subTopicRows) {
  const programs = programRows.map((row) => normalizeProgramRow(row));
  const levels = levelRows.map((row) => normalizeLevelRow(row));

  const levelsById = new Map(levels.map((row) => [row.id, row]));
  const modules = moduleRows.map((row) => normalizeModuleRow(row, levelsById));
  const modulesById = new Map(modules.map((row) => [row.id, row]));
  const topics = topicRows.map((row) => normalizeTopicRow(row, modulesById));
  const topicsById = new Map(topics.map((row) => [row.id, row]));
  const subTopics = subTopicRows.map((row) => normalizeSubTopicRow(row, topicsById));

  const subTopicsByTopicId = subTopics.reduce((acc, subTopic) => {
    if (!acc.has(subTopic.topic_id)) {
      acc.set(subTopic.topic_id, []);
    }

    acc.get(subTopic.topic_id).push(subTopic);
    return acc;
  }, new Map());

  const topicsByModuleId = topics.reduce((acc, topic) => {
    if (!acc.has(topic.module_id)) {
      acc.set(topic.module_id, []);
    }

    acc.get(topic.module_id).push({
      ...topic,
      sub_topics: (subTopicsByTopicId.get(topic.id) ?? []).sort((a, b) => a.order_index - b.order_index),
    });
    return acc;
  }, new Map());

  const modulesByLevelId = modules.reduce((acc, module) => {
    if (!acc.has(module.level_id)) {
      acc.set(module.level_id, []);
    }

    acc.get(module.level_id).push({
      ...module,
      topics: (topicsByModuleId.get(module.id) ?? []).sort((a, b) => a.order_index - b.order_index),
    });
    return acc;
  }, new Map());

  const levelsByProgramId = levels.reduce((acc, level) => {
    if (!acc.has(level.program_id)) {
      acc.set(level.program_id, []);
    }

    acc.get(level.program_id).push({
      ...level,
      modules: (modulesByLevelId.get(level.id) ?? []).sort((a, b) => a.order_index - b.order_index),
    });
    return acc;
  }, new Map());

  return programs.map((program) => ({
    ...program,
    levels: (levelsByProgramId.get(program.id) ?? []).sort((a, b) => a.order_index - b.order_index),
  }));
}

export async function listCurriculum() {
  try {
    const [programs, levels, modules, topics, subTopics] = await Promise.all([
      runQuery(
        supabase
          .from("programs")
          .select("*")
          .order("name_en", { ascending: true }),
      ),
      runQuery(
        supabase
          .from("levels")
          .select("*")
          .order("order_index", { ascending: true })
          .order("level_code", { ascending: true }),
      ),
      runQuery(
        supabase
          .from("modules")
          .select("*")
          .order("order_index", { ascending: true })
          .order("name_en", { ascending: true }),
      ),
      runQuery(
        supabase
          .from("topics")
          .select("*")
          .order("order_index", { ascending: true })
          .order("name_en", { ascending: true }),
      ),
      runQuery(
        supabase
          .from("sub_topics")
          .select("*")
          .order("order_index", { ascending: true })
          .order("key", { ascending: true }),
      ),
    ]);

    for (const result of [programs, levels, modules, topics, subTopics]) {
      if (!result.success) {
        return result;
      }
    }

    return {
      success: true,
      data: {
        programs: buildCurriculumTree(
          programs.data ?? [],
          levels.data ?? [],
          modules.data ?? [],
          topics.data ?? [],
        ),
        hierarchy: buildCurriculumTreeWithSubTopics(
          programs.data ?? [],
          levels.data ?? [],
          modules.data ?? [],
          topics.data ?? [],
          subTopics.data ?? [],
        ),
      },
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function createProgram(payload) {
  return runQuery(
    supabase
      .from("programs")
      .insert({
        code: payload.code,
        name_id: payload.name_id,
        name_en: payload.name_en,
        name_ar: payload.name_ar,
        level: payload.level,
      })
      .select("*")
      .single(),
  );
}

export async function updateProgram(id, payload) {
  return runQuery(
    supabase
      .from("programs")
      .update({
        code: payload.code,
        name_id: payload.name_id,
        name_en: payload.name_en,
        name_ar: payload.name_ar,
        level: payload.level,
      })
      .eq("id", id)
      .select("*")
      .single(),
  );
}

export async function deleteProgram(id) {
  return runQuery(supabase.from("programs").delete().eq("id", id).select("*").single());
}

export async function createLevel(payload) {
  const programCheck = await ensureProgramExists(payload.program_id);
  if (!programCheck.success) return programCheck;

  return runQuery(
    supabase
      .from("levels")
      .insert({
        program_id: payload.program_id,
        level_code: payload.level_code,
        order_index: payload.order_index ?? 0,
      })
      .select("*")
      .single(),
  );
}

export async function updateLevel(id, payload) {
  const programCheck = await ensureProgramExists(payload.program_id);
  if (!programCheck.success) return programCheck;

  return runQuery(
    supabase
      .from("levels")
      .update({
        program_id: payload.program_id,
        level_code: payload.level_code,
        order_index: payload.order_index ?? 0,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single(),
  );
}

export async function deleteLevel(id) {
  return runQuery(supabase.from("levels").delete().eq("id", id).select("*").single());
}

export async function createModule(payload) {
  const programCheck = await ensureProgramExists(payload.program_id);
  if (!programCheck.success) return programCheck;

  const levelCheck = await ensureLevelForProgram(payload.program_id, payload.level);
  if (!levelCheck.success) return levelCheck;

  return runQuery(
    supabase
      .from("modules")
      .insert({
        program_id: payload.program_id,
        level_id: levelCheck.data.id,
        level: payload.level,
        key: normalizeText(payload.key),
        name_id: payload.name_id,
        name_en: payload.name_en,
        name_ar: payload.name_ar,
        alias: normalizeText(payload.alias),
        order_index: Math.round(payload.level * 10),
      })
      .select("*")
      .single(),
  );
}

export async function updateModule(id, payload) {
  const programCheck = await ensureProgramExists(payload.program_id);
  if (!programCheck.success) return programCheck;

  const levelCheck = await ensureLevelForProgram(payload.program_id, payload.level);
  if (!levelCheck.success) return levelCheck;

  return runQuery(
    supabase
      .from("modules")
      .update({
        program_id: payload.program_id,
        level_id: levelCheck.data.id,
        level: payload.level,
        key: normalizeText(payload.key),
        name_id: payload.name_id,
        name_en: payload.name_en,
        name_ar: payload.name_ar,
        alias: normalizeText(payload.alias),
        order_index: Math.round(payload.level * 10),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single(),
  );
}

export async function deleteModule(id) {
  return runQuery(supabase.from("modules").delete().eq("id", id).select("*").single());
}

export async function listTopics({ publishedOnly = false } = {}) {
  const levelsResult = await runQuery(
    supabase.from("levels").select("id, program_id, level_code, order_index"),
  );
  if (!levelsResult.success) return levelsResult;

  const query = supabase
    .from("topics")
    .select("*")
    .order("order_index", { ascending: true })
    .order("key", { ascending: true });

  if (publishedOnly) {
    query.eq("is_published", true);
  }

  const [topicsResult, modulesResult] = await Promise.all([
    runQuery(query),
    runQuery(
      supabase
        .from("modules")
        .select("id, program_id, level_id, key, module_key, name_en, name_id, name_ar, alias, order_index, sort_order"),
    ),
  ]);

  if (!topicsResult.success) return topicsResult;
  if (!modulesResult.success) return modulesResult;

  const levelsById = new Map((levelsResult.data ?? []).map((row) => [row.id, normalizeLevelRow(row)]));
  const modulesById = new Map(
    (modulesResult.data ?? []).map((row) => [row.id, normalizeModuleRow(row, levelsById)]),
  );

  return {
    success: true,
    data: (topicsResult.data ?? []).map((row) => normalizeTopicRow(row, modulesById)),
    error: null,
  };
}

export async function listSubTopics() {
  return runQuery(
    supabase
      .from("sub_topics")
      .select("*")
      .order("order_index", { ascending: true })
      .order("key", { ascending: true }),
  );
}

export async function createTopic(payload) {
  const moduleCheck = await ensureModuleExists(payload.module_id);
  if (!moduleCheck.success) return moduleCheck;

  return runQuery(
    supabase
      .from("topics")
      .insert({
        module_id: payload.module_id,
        key: normalizeText(payload.key),
        name_id: payload.name_id,
        name_en: payload.name_en,
        name_ar: payload.name_ar,
        alias: normalizeText(payload.alias),
        content: payload.content ?? "",
        metadata: payload.metadata ?? {},
        is_published: payload.is_published ?? true,
      })
      .select("*")
      .single(),
  );
}

export async function updateTopic(id, payload) {
  const moduleCheck = await ensureModuleExists(payload.module_id);
  if (!moduleCheck.success) return moduleCheck;

  return runQuery(
    supabase
      .from("topics")
      .update({
        module_id: payload.module_id,
        key: normalizeText(payload.key),
        name_id: payload.name_id,
        name_en: payload.name_en,
        name_ar: payload.name_ar,
        alias: normalizeText(payload.alias),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single(),
  );
}

export async function deleteTopic(id) {
  return runQuery(supabase.from("topics").delete().eq("id", id).select("*").single());
}

export async function createSubTopic(payload) {
  return runQuery(
    supabase
      .from("sub_topics")
      .insert({
        topic_id: payload.topic_id,
        key: normalizeText(payload.key),
        name_id: payload.name_id,
        name_en: payload.name_en,
        name_ar: payload.name_ar,
        alias: normalizeText(payload.alias),
        order_index: payload.order_index ?? 0,
      })
      .select("*")
      .single(),
  );
}

export async function updateSubTopic(id, payload) {
  return runQuery(
    supabase
      .from("sub_topics")
      .update({
        topic_id: payload.topic_id,
        key: normalizeText(payload.key),
        name_id: payload.name_id,
        name_en: payload.name_en,
        name_ar: payload.name_ar,
        alias: normalizeText(payload.alias),
        order_index: payload.order_index ?? 0,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single(),
  );
}

export async function deleteSubTopic(id) {
  return runQuery(supabase.from("sub_topics").delete().eq("id", id).select("*").single());
}

export async function listStudentTopics() {
  return listTopics({ publishedOnly: true });
}

export async function listTopicRelatedCorrections({ moduleId, category }) {
  const moduleCheck = await ensureModuleExists(moduleId);
  if (!moduleCheck.success) return moduleCheck;

  const moduleKey = moduleCheck.data.key ?? moduleCheck.data.module_key ?? moduleCheck.data.name;

  const query = supabase
    .from("correction_notes")
    .select("letter_text, category, mistake_type")
    .eq("module", moduleKey)
    .order("category", { ascending: true })
    .order("letter_text", { ascending: true });

  if (category) {
    query.eq("category", category);
  }

  return runQuery(query);
}

export const curriculumService = {
  listCurriculum,
  createProgram,
  updateProgram,
  deleteProgram,
  createLevel,
  updateLevel,
  deleteLevel,
  createModule,
  updateModule,
  deleteModule,
  listTopics,
  createTopic,
  updateTopic,
  deleteTopic,
  listSubTopics,
  createSubTopic,
  updateSubTopic,
  deleteSubTopic,
  listStudentTopics,
  listTopicRelatedCorrections,
};
