DELIMITER $$

CREATE PROCEDURE delete_session(
    IN p_userId INT
)
BEGIN
    DELETE FROM session_table WHERE userId = p_userId;
    SELECT 200 AS status, 'Logged out successfully' AS message;
END $$

DELIMITER ;
