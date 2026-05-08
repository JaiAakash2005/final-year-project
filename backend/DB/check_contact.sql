DELIMITER $$

CREATE PROCEDURE check_contact(
    IN p_hash_mobile VARCHAR(256)
)
BEGIN
    DECLARE v_userId INT DEFAULT NULL;

    SELECT userId
    INTO v_userId
    FROM users
    WHERE mobile_hash = p_hash_mobile
    LIMIT 1;

    IF v_userId IS NULL THEN
        SELECT 
            400 AS status,
            'User not on the app' AS message,
            NULL AS userId;
    ELSE
        SELECT 
            200 AS status,
            'User exists' AS message,
            v_userId AS userId;
    END IF;
END $$

DELIMITER ;



