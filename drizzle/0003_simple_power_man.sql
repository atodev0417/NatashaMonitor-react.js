ALTER TABLE `portals` ADD `isPublic` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `portals` ADD `createdBy` varchar(64);--> statement-breakpoint
ALTER TABLE `portals` ADD `authorName` varchar(255);