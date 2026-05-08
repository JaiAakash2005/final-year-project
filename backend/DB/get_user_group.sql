DELIMITER $$

CREATE PROCEDURE sp_get_user_groups (
  IN p_user_id INT
)
BEGIN
  SELECT
    g.group_id     AS groupId,
    g.group_key    AS groupKey,
    g.group_name   AS groupName,
    gm.role        AS role,
    g.created_at   AS createdAt
  FROM group_members gm
  JOIN groupes g ON g.group_id = gm.group_id
  WHERE gm.userId = p_user_id
  ORDER BY g.created_at DESC;
END$$

DELIMITER ;
