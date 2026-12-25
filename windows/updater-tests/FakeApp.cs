// The app of the tests. It writes that it opened, and waits until the test tells it to close.
using System;
using System.IO;
using System.Threading;
class FakeApp
{
    static void Main(string[] args)
    {
        var folder = Environment.GetEnvironmentVariable("FAKE_APP_FOLDER");
        File.AppendAllText(Path.Combine(folder, "opened.txt"), VERSION.Text + Environment.NewLine);
        if (args.Length > 0 && args[0] == "wait") while (!File.Exists(Path.Combine(folder, "close.txt"))) Thread.Sleep(50);
    }
}
