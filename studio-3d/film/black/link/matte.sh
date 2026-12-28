set -eu
export BLOODSHOT_TRACE=cpu
# 場景固定讀 ready.png。每個課程狀態沿用推鏡最後一幀的材質、燈光和相機。
mkdir -p /film/matte
test ! -e /film/matte/original.png
mv /film/ready.png /film/matte/original.png
trap 'mv -f /film/matte/original.png /film/ready.png' EXIT
for i in 0 1 2 3 4 5 6 7; do
    cp "/film/step$i.png" /film/ready.png
    target/link --stills /film/matte --at f167 --size 1280x720 --scale 1
    mv /film/matte/f167.png "/film/matte/$i.png"
done
