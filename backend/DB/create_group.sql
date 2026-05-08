DELIMITER $$

CREATE PROCEDURE sp_create_group (
  IN p_creator_id INT,
  IN p_group_name VARCHAR(100),
  IN p_group_key CHAR(36),
  IN p_members_json JSON
)
BEGIN
  DECLARE v_group_id INT;
  DECLARE v_member_id INT;
  DECLARE v_index INT DEFAULT 0;
  DECLARE v_total INT;

  START TRANSACTION;

  -- 1️⃣ Create group
  INSERT INTO groupes (group_key, group_name, created_by)
  VALUES (p_group_key, p_group_name, p_creator_id);

  SET v_group_id = LAST_INSERT_ID();

  -- 2️⃣ Add creator as admin
  INSERT INTO group_members (group_id, userId, role, added_by)
  VALUES (v_group_id, p_creator_id, 'admin', p_creator_id);

  -- 3️⃣ Add other members
  SET v_total = JSON_LENGTH(p_members_json);

  WHILE v_index < v_total DO
    SET v_member_id = JSON_EXTRACT(p_members_json, CONCAT('$[', v_index, ']'));

    -- Prevent adding creator again
    IF v_member_id <> p_creator_id THEN
      INSERT IGNORE INTO group_members (
        group_id,
        userId,
        role,
        added_by
      )
      VALUES (
        v_group_id,
        v_member_id,
        'member',
        p_creator_id
      );
    END IF;

    SET v_index = v_index + 1;
  END WHILE;

  COMMIT;

  -- 4️⃣ Return group info
  SELECT v_group_id AS groupId, p_group_key AS groupKey;
END$$

DELIMITER ;
