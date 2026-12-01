package uz.yuter.bura;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.GamesSignInClient;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.PlayGamesSdk;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;
import java.nio.charset.StandardCharsets;

/**
 * Cloud save through Google Play Games (Saved Games): the player signs in with
 * the Google account on the phone, and the game's progress is stored in one
 * snapshot that any phone with the same account can load.
 */
@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {

    private static final String SNAPSHOT = "bura_progress";
    private boolean configured = false;

    @Override
    public void load() {
        String id = getContext().getString(R.string.game_services_project_id).trim();
        configured = !id.isEmpty() && !id.equals("0");
        if (configured) {
            PlayGamesSdk.initialize(getContext());
        }
    }

    private boolean ready(PluginCall call) {
        if (!configured) {
            call.reject("Play Games is not configured", "NOT_CONFIGURED");
            return false;
        }
        return true;
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject res = new JSObject();
        res.put("configured", configured);
        if (!configured) {
            res.put("signedIn", false);
            call.resolve(res);
            return;
        }
        PlayGames.getGamesSignInClient(getActivity())
            .isAuthenticated()
            .addOnCompleteListener(task -> {
                res.put("signedIn", task.isSuccessful() && task.getResult().isAuthenticated());
                call.resolve(res);
            });
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        if (!ready(call)) return;
        GamesSignInClient client = PlayGames.getGamesSignInClient(getActivity());
        client.signIn().addOnCompleteListener(task -> {
            boolean ok = task.isSuccessful() && task.getResult().isAuthenticated();
            if (!ok) {
                call.reject("Sign-in was cancelled or failed", "SIGN_IN_FAILED");
                return;
            }
            PlayGames.getPlayersClient(getActivity())
                .getCurrentPlayer()
                .addOnCompleteListener(p -> {
                    JSObject res = new JSObject();
                    res.put("signedIn", true);
                    if (p.isSuccessful() && p.getResult() != null) res.put("player", p.getResult().getDisplayName());
                    call.resolve(res);
                });
        });
    }

    @PluginMethod
    public void save(PluginCall call) {
        if (!ready(call)) return;
        String data = call.getString("data", "");
        SnapshotsClient snapshots = PlayGames.getSnapshotsClient(getActivity());
        snapshots
            .open(SNAPSHOT, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED)
            .addOnFailureListener(e -> call.reject(e.getMessage(), "SAVE_FAILED"))
            .addOnSuccessListener(result -> {
                Snapshot snapshot = result.getData();
                if (snapshot == null) {
                    call.reject("Snapshot conflict", "SAVE_FAILED");
                    return;
                }
                snapshot.getSnapshotContents().writeBytes(data.getBytes(StandardCharsets.UTF_8));
                SnapshotMetadataChange change = new SnapshotMetadataChange.Builder().setDescription("Bura progress").build();
                snapshots
                    .commitAndClose(snapshot, change)
                    .addOnSuccessListener(meta -> call.resolve())
                    .addOnFailureListener(e -> call.reject(e.getMessage(), "SAVE_FAILED"));
            });
    }

    @PluginMethod
    public void load(PluginCall call) {
        if (!ready(call)) return;
        SnapshotsClient snapshots = PlayGames.getSnapshotsClient(getActivity());
        snapshots
            .open(SNAPSHOT, true, SnapshotsClient.RESOLUTION_POLICY_MOST_RECENTLY_MODIFIED)
            .addOnFailureListener(e -> call.reject(e.getMessage(), "LOAD_FAILED"))
            .addOnSuccessListener(result -> {
                Snapshot snapshot = result.getData();
                JSObject res = new JSObject();
                if (snapshot == null) {
                    res.put("data", null);
                    call.resolve(res);
                    return;
                }
                try {
                    byte[] bytes = snapshot.getSnapshotContents().readFully();
                    res.put("data", bytes == null || bytes.length == 0 ? null : new String(bytes, StandardCharsets.UTF_8));
                    call.resolve(res);
                } catch (Exception e) {
                    call.reject(e.getMessage(), "LOAD_FAILED");
                } finally {
                    snapshots.discardAndClose(snapshot);
                }
            });
    }
}
