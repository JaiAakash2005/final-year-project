DELIMITER $$

CREATE PROCEDURE verify_session(
    IN p_guid VARCHAR(36)
)
BEGIN
    SELECT userId
    FROM session_table
    WHERE guid = UUID_TO_BIN(p_guid)
      AND expiry_at > NOW()
	LIMIT 1;
END $$

DELIMITER ;
