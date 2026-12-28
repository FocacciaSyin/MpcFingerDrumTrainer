set -eu
cd /film
ffmpeg -v error -y -ss 12 -i Aftertouch-Link.mp4 -t 15 -c:v libx264 -preset fast -threads 4 -crf 15 -c:a aac -b:a 224k -movflags +faststart USB-Lesson.mp4
ffmpeg -v error -xerror -i USB-Lesson.mp4 -f null -
ffmpeg -v error -y -i USB-Lesson.mp4 -vf 'select=eq(n\,25)+eq(n\,61)+eq(n\,104)+eq(n\,141)+eq(n\,171)+eq(n\,195)+eq(n\,264)+eq(n\,288),scale=640:360,tile=2x4' -frames:v 1 lesson-board.png
ffmpeg -v error -y -i /art/aftertouch.mp4 -i Aftertouch-Link.mp4 -filter_complex '[0:v]scale=640:360[a];[1:v]trim=end_frame=192,scale=640:360[b];[a][b]hstack=shortest=1[v]' -map '[v]' -map 1:a -t 8 -threads 3 -crf 16 -preset fast -c:a copy -movflags +faststart Compare-Intro.mp4
ffmpeg -v error -xerror -i Compare-Intro.mp4 -f null -
ffprobe -v error -count_frames -show_entries stream=codec_name,duration,nb_read_frames,width,height,channels -of json USB-Lesson.mp4 | tee clip.json
jq -e '.streams | length==2 and .[0].nb_read_frames=="360" and .[1].channels==2 and all(.[]; .duration=="15.000000")' clip.json
