
CREATE OR REPLACE FUNCTION public.get_judge_round_data(_judge_id uuid, _round_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _comp_id uuid;
  _cat_id uuid;
  _result json;
BEGIN
  SELECT competition_id INTO _comp_id
  FROM public.competition_judges WHERE id = _judge_id;

  IF _comp_id IS NULL THEN RETURN NULL; END IF;

  IF NOT EXISTS (SELECT 1 FROM public.competition_rounds WHERE id = _round_id AND competition_id = _comp_id) THEN
    RETURN NULL;
  END IF;

  SELECT category_id INTO _cat_id
  FROM public.competition_rounds WHERE id = _round_id;

  SELECT json_build_object(
    'round', (SELECT row_to_json(r) FROM public.competition_rounds r WHERE r.id = _round_id),
    'criteria', COALESCE((
      SELECT json_agg(row_to_json(c) ORDER BY c.sort_order)
      FROM public.round_assessment_criteria c WHERE c.round_id = _round_id
    ), '[]'::json),
    'competition_criteria', COALESCE((
      SELECT json_agg(row_to_json(cc) ORDER BY cc.sort_order)
      FROM public.competition_assessment_criteria cc WHERE cc.competition_id = _comp_id
    ), '[]'::json),
    'category_criteria', COALESCE((
      SELECT json_agg(row_to_json(cac) ORDER BY cac.sort_order)
      FROM public.category_assessment_criteria cac WHERE cac.category_id = _cat_id
    ), '[]'::json),
    'prompts', COALESCE((
      SELECT json_agg(
        json_build_object(
          'id', p.id,
          'prompt_number', p.prompt_number,
          'surah_number', p.surah_number,
          'start_verse', p.start_verse,
          'end_verse', p.end_verse,
          'status', p.status,
          'participants', COALESCE((
            SELECT json_agg(
              json_build_object(
                'id', pp.id,
                'participant_id', pp.participant_id,
                'participant', (SELECT row_to_json(cp) FROM public.competition_participants cp WHERE cp.id = pp.participant_id)
              )
            )
            FROM public.prompt_participants pp WHERE pp.prompt_id = p.id
          ), '[]'::json)
        ) ORDER BY p.prompt_number
      )
      FROM public.competition_prompts p WHERE p.round_id = _round_id
    ), '[]'::json),
    'scores', COALESCE((
      SELECT json_agg(row_to_json(s))
      FROM public.prompt_scores s
      WHERE s.prompt_id IN (SELECT id FROM public.competition_prompts WHERE round_id = _round_id)
    ), '[]'::json)
  ) INTO _result;

  RETURN _result;
END;
$function$;
