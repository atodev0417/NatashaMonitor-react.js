CREATE TABLE `alert_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recipients` text NOT NULL,
	`negativeThreshold` int NOT NULL DEFAULT 20,
	`urgentScoreThreshold` int NOT NULL DEFAULT 3,
	`alertOnNegativePeak` boolean NOT NULL DEFAULT true,
	`alertOnUrgent` boolean NOT NULL DEFAULT true,
	`dailyReportEnabled` boolean NOT NULL DEFAULT true,
	`dailyReportHour` int NOT NULL DEFAULT 8,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `alert_settings_id` PRIMARY KEY(`id`)
);
