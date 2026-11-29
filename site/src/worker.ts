import handler, {
	createScheduledHandler,
	EmDashRoom,
	EmDashRoomSite,
} from "@emdash-cms/cloudflare/worker";

// EmDashRoom backs the EMDASH_ROOMS co-editing binding, and rooms call back into the site
// through EmDashRoomSite. PluginBridge is left out: no sandboxed plugins, no Worker Loader.
export { EmDashRoom, EmDashRoomSite };

export default {
	...handler,
	scheduled: createScheduledHandler(),
} satisfies ExportedHandler;
