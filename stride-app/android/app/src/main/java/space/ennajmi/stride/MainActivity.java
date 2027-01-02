package space.ennajmi.stride;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(StridePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
