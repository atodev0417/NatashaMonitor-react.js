CREATE TABLE `ai_news` (
	`id` int AUTO_INCREMENT NOT NULL,
	`source` varchar(255) NOT NULL,
	`sourceUrl` varchar(500),
	`title` text NOT NULL,
	`summary` text NOT NULL,
	`url` varchar(1000),
	`category` varchar(100) DEFAULT 'IA Geral',
	`relevance` enum('alta','media','baixa') DEFAULT 'media',
	`publishedAt` timestamp NOT NULL DEFAULT (now()),
	`collectedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ai_news_id` PRIMARY KEY(`id`)
);
