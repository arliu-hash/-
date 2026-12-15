// Encode the browser's fixed-time-step captures with the native macOS H.264 encoder.
import Foundation
import AVFoundation
import ImageIO
import CoreGraphics
let width = 1280, height = 720, fps: Int32 = 24
let url = URL(fileURLWithPath:"previews/HangingGarden-V2.mp4")
let writer = try AVAssetWriter(outputURL:url,fileType:.mp4)
let settings:[String:Any] = [
 AVVideoCodecKey:AVVideoCodecType.h264, AVVideoWidthKey:width, AVVideoHeightKey:height,
 AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:8800000,AVVideoExpectedSourceFrameRateKey:fps,AVVideoMaxKeyFrameIntervalKey:48]
]
let input = AVAssetWriterInput(mediaType:.video,outputSettings:settings)
let attrs:[String:Any] = [kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,kCVPixelBufferWidthKey as String:width,kCVPixelBufferHeightKey as String:height]
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:input,sourcePixelBufferAttributes:attrs)
writer.add(input)
guard writer.startWriting() else {fatalError(String(describing:writer.error))}
writer.startSession(atSourceTime:.zero)
let colorSpace = CGColorSpaceCreateDeviceRGB()
for frame in 0..<576 {
 autoreleasepool {
    let src = URL(fileURLWithPath:String(format:"output/frames/%04d.jpg",frame))
    let image = CGImageSourceCreateImageAtIndex(CGImageSourceCreateWithURL(src as CFURL,nil)!,0,nil)!
    while !input.isReadyForMoreMediaData {
      if writer.status == .failed {fatalError(String(describing:writer.error))}
      Thread.sleep(forTimeInterval:0.002)
    }
    var candidate: CVPixelBuffer?
    guard CVPixelBufferPoolCreatePixelBuffer(nil,adaptor.pixelBufferPool!,&candidate)==kCVReturnSuccess, let pixel=candidate else{fatalError("pixel pool")}
    CVPixelBufferLockBaseAddress(pixel,[])
    let context = CGContext(data:CVPixelBufferGetBaseAddress(pixel),width:width,height:height,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(pixel),space:colorSpace,bitmapInfo:CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
    context.draw(image,in:CGRect(x:0,y:0,width:width,height:height))
    CVPixelBufferUnlockBaseAddress(pixel,[])
    guard adaptor.append(pixel,withPresentationTime:CMTime(value:Int64(frame),timescale:fps)) else {fatalError(String(describing:writer.error))}
 }
}
input.markAsFinished()
let done = DispatchSemaphore(value:0)
writer.finishWriting { done.signal() }
done.wait()
guard writer.status == .completed else{fatalError(String(describing:writer.error))}
let asset = AVURLAsset(url:url)
let track=asset.tracks(withMediaType:.video).first!
let seconds=CMTimeGetSeconds(asset.duration)
print("Movie",track.naturalSize,track.nominalFrameRate,"fps",seconds,"seconds")
precondition(seconds>=23.99)
let generator=AVAssetImageGenerator(asset:asset)
let cg=try generator.copyCGImage(at:CMTime(seconds:17,preferredTimescale:600),actualTime:nil)
print("Decoded",cg.width,cg.height)
