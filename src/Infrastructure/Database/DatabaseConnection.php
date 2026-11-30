<?php

declare(strict_types=1);

namespace App\Infrastructure\Database;

use PDO;
use RuntimeException;

final class DatabaseConnection
{
    public static function connect(): PDO
    {
        $host = self::getEnv('DB_HOST');
        $port = self::getEnv('DB_PORT');
        $database = self::getEnv('DB_NAME');
        $username = self::getEnv('DB_USER');
        $password = self::getEnv('DB_PASSWORD');

        $dsn = "mysql:host={$host};port={$port};dbname={$database};charset=utf8mb4";

        return new PDO(
            $dsn,
            $username,
            $password,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET time_zone = '+00:00'",
            ]
        );
    }

    private static function getEnv(string $key): string
    {
        $value = getenv($key);

        if ($value === false || $value === '') {
            throw new RuntimeException(
                "Missing environment variable: {$key}"
            );
        }

        return $value;
    }
}