set -eu
cd /film
# 用原始無字幕畫格逐幀核對，略過段名字卡及最下面的播放指示。
ffmpeg -v error -xerror -y -i Three-Grooves.mp4 -r 24 -f concat -i /tmp/frames.txt \
    -filter_complex '[0:v]crop=638:644:642:0[clip];[1:v]format=yuv420p,crop=638:644:642:0[ref];[clip][ref]ssim=stats_file=grooves-ssim.log:shortest=1' -f null -
awk '{split($2,a,":");if(NR==1 || a[2]<m)m=a[2]} END {print NR,"frames, min Y SSIM",m;exit !(NR==576 && m>0.95)}' grooves-ssim.log
ffmpeg -v error -y -i Three-Grooves.mp4 -vf 'crop=624:18:430:674' -pix_fmt rgb24 -f rawvideo bars.rgb
