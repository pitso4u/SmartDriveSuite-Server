import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.text.TextUtils;
import android.widget.ImageView;
import timber.log.Timber;

import com.bumptech.glide.Glide;
import com.bumptech.glide.load.DataSource;
import com.bumptech.glide.load.engine.DiskCacheStrategy;
import com.bumptech.glide.load.engine.GlideException;
import com.bumptech.glide.request.RequestListener;
import com.bumptech.glide.request.target.Target;
import com.example.bakubunglearnersadminapp.R;
import com.example.bakubunglearnersadminapp.utils.ImageUrlUtils;

import android.content.Context;
import android.graphics.drawable.Drawable;
import androidx.annotation.Nullable;

    private String resolveBaseImageUrl() {
        String baseUrl = ImageUrlUtils.getBaseUrl(context);
        if (TextUtils.isEmpty(baseUrl)) {
            Timber.e("Unable to resolve base URL from configuration");
            return "";
        }

        if (!baseUrl.endsWith("/")) {
            baseUrl = baseUrl + "/";
        }

        return baseUrl + "uploads/";
    }

    private void loadFromCache(String imageFileName, int version, ImageView imageView) {
