DELIMITER $$

CREATE PROCEDURE create_session(
    IN p_userId INT
)
BEGIN
    DECLARE v_guid BINARY(16);
    
    DELETE FROM session_table WHERE userId=p_userId;

    -- generate UUID
    SET v_guid = UUID_TO_BIN(UUID());

    -- insert session
    INSERT INTO session_table (userId, guid,expiry_at)
    VALUES (p_userId, v_guid,DATE_ADD(NOW(), INTERVAL 2 DAY));

    -- return the created guid
    SELECT BIN_TO_UUID(v_guid) AS session_guid;
END $$

DELIMITER ;
